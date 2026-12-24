"""Agrega el respaldo automático de precios del día.

Revision ID: 0005_daily_prices
Revises: 0004_sales_void
Create Date: 2026-12-23
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0005_daily_prices"
down_revision: str | None = "0004_sales_void"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        create table if not exists public.daily_prices (
          business_date date not null,
          product_id text not null,
          unit text not null,
          normal_price numeric(10,2) not null,
          promotion_price numeric(10,2),
          wholesale_price numeric(10,2),
          updated_at_utc timestamptz not null,
          primary key (business_date, product_id),
          constraint daily_prices_unit_valid check (unit in ('piece','kg')),
          constraint daily_prices_prices_positive check (
            normal_price > 0
            and (promotion_price is null or promotion_price > 0)
            and (wholesale_price is null or wholesale_price > 0)
          )
        )
        """
    )
    op.execute("alter table public.daily_prices enable row level security")
    op.execute(
        """
        do $$
        begin
          if exists (select 1 from pg_roles where rolname = 'anon') then
            revoke all on table public.daily_prices from anon;
          end if;
          if exists (select 1 from pg_roles where rolname = 'authenticated') then
            revoke all on table public.daily_prices from authenticated;
          end if;
          if not exists (select 1 from pg_roles where rolname = 'polleria_api') then
            create role polleria_api nologin;
          end if;
        end $$;
        """
    )
    op.execute("grant select, insert, update, delete on table public.daily_prices to polleria_api")
    op.execute("drop policy if exists polleria_api_all on public.daily_prices")
    op.execute(
        "create policy polleria_api_all on public.daily_prices "
        "for all to polleria_api using (true) with check (true)"
    )


def downgrade() -> None:
    op.execute("drop policy if exists polleria_api_all on public.daily_prices")
    op.execute("drop table if exists public.daily_prices")
