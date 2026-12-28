"""Multi-sucursal: sucursales, usuarios, sesiones y datos por sucursal (spec 026).

Revision ID: 0006_multisucursal
Revises: 0005_daily_prices
Create Date: 2026-12-28
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0006_multisucursal"
down_revision: str | None = "0005_daily_prices"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None

NEW_TABLES = ("branches", "users", "sessions", "login_throttle")
APP_TABLES = (
    "catalog_meta",
    "categories",
    "product_prices",
    "products",
    "sale_lines",
    "sales",
    "daily_prices",
    "branches",
    "users",
    "sessions",
    "login_throttle",
)


def _grant_and_rls(table: str) -> None:
    op.execute(f"alter table public.{table} enable row level security")
    op.execute(
        f"""
        do $$
        begin
          if exists (select 1 from pg_roles where rolname = 'anon') then
            revoke all on table public.{table} from anon;
          end if;
          if exists (select 1 from pg_roles where rolname = 'authenticated') then
            revoke all on table public.{table} from authenticated;
          end if;
          if not exists (select 1 from pg_roles where rolname = 'polleria_api') then
            create role polleria_api nologin;
          end if;
        end $$;
        """
    )
    op.execute(f"grant select, insert, update, delete on table public.{table} to polleria_api")
    op.execute(f"drop policy if exists polleria_api_all on public.{table}")
    op.execute(
        f"create policy polleria_api_all on public.{table} "
        "for all to polleria_api using (true) with check (true)"
    )


def upgrade() -> None:
    op.execute(
        """
        create table public.branches (
          id text primary key,
          name text not null,
          address text not null,
          phone text,
          active boolean not null default true,
          constraint branches_name_length check (length(name) between 1 and 60),
          constraint branches_address_length check (length(address) between 1 and 100)
        )
        """
    )
    op.execute(
        """
        insert into public.branches (id, name, address) values
          ('tere', 'Tere', 'Juan Álvarez 1430A'),
          ('tlaquepaque', 'Tlaquepaque', 'Porvenir 275'),
          ('zapopan', 'Zapopan', 'Emiliano Zapata 40')
        on conflict (id) do nothing
        """
    )
    op.execute(
        """
        create table public.users (
          id bigint generated always as identity primary key,
          username text not null unique,
          password_hash text not null,
          role text not null,
          branch_id text references public.branches(id) on delete restrict,
          active boolean not null default true,
          created_at timestamptz not null default now(),
          constraint users_role_valid check (role in ('branch','admin')),
          constraint users_username_normalized check (
            username = lower(username) and length(username) between 1 and 40
          ),
          constraint users_branch_role_consistent check (
            (role = 'branch' and branch_id is not null)
            or (role = 'admin' and branch_id is null)
          )
        )
        """
    )
    op.execute(
        """
        create table public.sessions (
          id bigint generated always as identity primary key,
          token_hash text not null unique,
          user_id bigint not null references public.users(id) on delete cascade,
          created_at timestamptz not null default now(),
          expires_at timestamptz not null,
          revoked_at timestamptz
        )
        """
    )
    op.execute("create index sessions_user_idx on public.sessions (user_id)")
    op.execute(
        """
        create table public.login_throttle (
          key text primary key,
          failed_count integer not null default 0 check (failed_count >= 0),
          window_started_at timestamptz not null,
          locked_until timestamptz
        )
        """
    )

    # Precios por sucursal: primero se separa la unicidad vieja (product_id, tier),
    # luego se copian los precios vigentes de Tlaquepaque a Tere y Zapopan.
    op.execute("alter table public.product_prices add column branch_id text")
    op.execute("update public.product_prices set branch_id = 'tlaquepaque' where branch_id is null")
    op.execute(
        "alter table public.product_prices "
        "drop constraint if exists product_prices_product_tier_key"
    )
    op.execute("drop index if exists public.product_prices_one_default_idx")
    op.execute(
        """
        insert into public.product_prices (branch_id, product_id, tier, price, is_default)
        select b.id, pp.product_id, pp.tier, pp.price, pp.is_default
        from public.product_prices pp
        cross join (values ('tere'), ('zapopan')) as b(id)
        where pp.branch_id = 'tlaquepaque'
          and not exists (
            select 1 from public.product_prices existing
            where existing.branch_id = b.id
              and existing.product_id = pp.product_id
              and existing.tier = pp.tier
          )
        """
    )
    op.execute("alter table public.product_prices alter column branch_id set not null")
    op.execute(
        "alter table public.product_prices add constraint product_prices_branch_id_fkey "
        "foreign key (branch_id) references public.branches(id) on delete restrict"
    )
    op.execute(
        "alter table public.product_prices add constraint "
        "product_prices_branch_product_tier_key unique (branch_id, product_id, tier)"
    )
    op.execute(
        "create unique index product_prices_one_default_idx "
        "on public.product_prices (branch_id, product_id) where is_default"
    )

    # catalog_meta pasa de fila única a una fila por sucursal.
    op.execute("alter table public.catalog_meta add column branch_id text")
    op.execute("update public.catalog_meta set branch_id = 'tlaquepaque' where branch_id is null")
    op.execute(
        "insert into public.catalog_meta (id, updated_at) values (1, now()) "
        "on conflict (id) do nothing"
    )
    op.execute("update public.catalog_meta set branch_id = 'tlaquepaque' where branch_id is null")
    op.execute("alter table public.catalog_meta drop constraint if exists catalog_meta_single_row")
    op.execute("alter table public.catalog_meta drop constraint if exists catalog_meta_pkey")
    op.execute("alter table public.catalog_meta drop column id")
    op.execute("alter table public.catalog_meta alter column branch_id set not null")
    op.execute("alter table public.catalog_meta add primary key (branch_id)")
    op.execute(
        "alter table public.catalog_meta add constraint catalog_meta_branch_id_fkey "
        "foreign key (branch_id) references public.branches(id) on delete cascade"
    )
    op.execute(
        """
        insert into public.catalog_meta (branch_id, updated_at)
        select b.id, now() from public.branches b
        where not exists (select 1 from public.catalog_meta m where m.branch_id = b.id)
        """
    )

    # Precios del día por sucursal.
    op.execute("alter table public.daily_prices add column branch_id text")
    op.execute("update public.daily_prices set branch_id = 'tlaquepaque' where branch_id is null")
    op.execute("alter table public.daily_prices drop constraint if exists daily_prices_pkey")
    op.execute("alter table public.daily_prices alter column branch_id set not null")
    op.execute(
        "alter table public.daily_prices add primary key (branch_id, business_date, product_id)"
    )
    op.execute(
        "alter table public.daily_prices add constraint daily_prices_branch_id_fkey "
        "foreign key (branch_id) references public.branches(id) on delete restrict"
    )

    # Ventas por sucursal; las existentes pertenecen a Tlaquepaque.
    op.execute("alter table public.sales add column branch_id text")
    op.execute("update public.sales set branch_id = 'tlaquepaque' where branch_id is null")
    op.execute("alter table public.sales alter column branch_id set not null")
    op.execute(
        "alter table public.sales add constraint sales_branch_id_fkey "
        "foreign key (branch_id) references public.branches(id) on delete restrict"
    )
    op.execute("drop index if exists public.sales_business_date_idx")
    op.execute(
        "create index sales_branch_business_date_idx on public.sales (branch_id, business_date)"
    )

    for table in NEW_TABLES:
        _grant_and_rls(table)
    op.execute("grant usage, select on all sequences in schema public to polleria_api")


def downgrade() -> None:
    # Un downgrade solo es seguro antes de que existan datos multisu cursal.
    op.execute(
        """
        do $$
        begin
          if exists (select 1 from public.sales where branch_id <> 'tlaquepaque')
             or exists (select 1 from public.daily_prices where branch_id <> 'tlaquepaque')
             or exists (select 1 from public.product_prices where branch_id <> 'tlaquepaque')
             or exists (select 1 from public.users)
             or exists (select 1 from public.sessions) then
            raise exception
              'Downgrade 0006 bloqueado: existen datos multi-sucursal; restaura el respaldo previo';
          end if;
        end $$;
        """
    )

    for table in reversed(NEW_TABLES):
        op.execute(f"drop policy if exists polleria_api_all on public.{table}")
    for table in reversed(NEW_TABLES):
        op.execute(f"revoke all on table public.{table} from polleria_api")

    op.execute("drop index if exists public.sales_branch_business_date_idx")
    op.execute("alter table public.sales drop constraint if exists sales_branch_id_fkey")
    op.execute("alter table public.sales drop column if exists branch_id")
    op.execute("create index if not exists sales_business_date_idx on public.sales (business_date)")

    op.execute("alter table public.daily_prices drop constraint if exists daily_prices_pkey")
    op.execute(
        "alter table public.daily_prices drop constraint if exists "
        "daily_prices_branch_id_fkey"
    )
    op.execute("alter table public.daily_prices drop column if exists branch_id")
    op.execute("alter table public.daily_prices add primary key (business_date, product_id)")

    op.execute("delete from public.catalog_meta where branch_id <> 'tlaquepaque'")
    op.execute("alter table public.catalog_meta drop constraint if exists catalog_meta_pkey")
    op.execute(
        "alter table public.catalog_meta drop constraint if exists "
        "catalog_meta_branch_id_fkey"
    )
    op.execute("alter table public.catalog_meta add column id smallint")
    op.execute("update public.catalog_meta set id = 1")
    op.execute("alter table public.catalog_meta alter column id set not null")
    op.execute("alter table public.catalog_meta drop column if exists branch_id")
    op.execute("alter table public.catalog_meta add primary key (id)")
    op.execute(
        "alter table public.catalog_meta add constraint catalog_meta_single_row check (id = 1)"
    )

    op.execute("drop index if exists public.product_prices_one_default_idx")
    op.execute(
        "alter table public.product_prices drop constraint if exists "
        "product_prices_branch_product_tier_key"
    )
    op.execute(
        "alter table public.product_prices drop constraint if exists product_prices_branch_id_fkey"
    )
    op.execute("delete from public.product_prices where branch_id <> 'tlaquepaque'")
    op.execute("alter table public.product_prices drop column if exists branch_id")
    op.execute(
        "alter table public.product_prices add constraint product_prices_product_tier_key "
        "unique (product_id, tier)"
    )
    op.execute(
        "create unique index product_prices_one_default_idx "
        "on public.product_prices (product_id) where is_default"
    )

    op.execute("drop table if exists public.login_throttle")
    op.execute("drop table if exists public.sessions")
    op.execute("drop index if exists public.sessions_user_idx")
    op.execute("drop table if exists public.users")
    op.execute("drop table if exists public.branches")
