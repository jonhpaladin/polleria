from collections.abc import Iterator
from datetime import UTC, date, datetime
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from app.auth import get_active_branch_ids, get_auth_repository, get_current_user
from app.main import create_app
from app.repositories.auth import LoginResult
from app.repositories.sales import SaleBranchConflict
from app.routers.admin import get_admin_repository
from app.routers.catalog import get_catalog_repository
from app.routers.daily_prices import get_daily_price_repository
from app.routers.health import check_database
from app.routers.reports import get_report_repository
from app.routers.sync import get_sale_repository
from app.schemas.admin import AdminProductUpdateIn
from app.schemas.catalog import CatalogOut, CategoryOut, PriceOut, ProductOut
from app.schemas.daily_prices import DailyPriceRowOut, DailyPriceSheetIn, DailyPriceSheetOut
from app.schemas.reports import CategoryReportOut, DailyReportOut, ProductReportOut
from app.schemas.sales import SaleLineOut, SaleOut
from app.schemas.sync import SyncTicketIn
from app.security import AuthUser

BRANCH_IDS = frozenset({"tere", "tlaquepaque", "zapopan"})
TLAQUEPAQUE_USER = AuthUser(
    user_id=2,
    username="tlaquepaque",
    role="branch",
    branch_id="tlaquepaque",
    branch_name="Tlaquepaque",
    branch_address="Porvenir 275",
    session_id=2,
)
TERE_USER = AuthUser(
    user_id=1,
    username="tere",
    role="branch",
    branch_id="tere",
    branch_name="Tere",
    branch_address="Juan Álvarez 1430A",
    session_id=1,
)
ADMIN_USER = AuthUser(
    user_id=4,
    username="admin",
    role="admin",
    branch_id=None,
    session_id=4,
)


def act_as(client: TestClient, user: AuthUser) -> None:
    """Cambia la identidad autenticada del cliente de pruebas."""
    client.app.dependency_overrides[get_current_user] = lambda: user


def build_catalog() -> CatalogOut:
    return CatalogOut(
        updated_at=datetime(2026, 11, 11, 18, 4, tzinfo=UTC),
        categories=[
            CategoryOut(id="cat-pollo", name="Pollo", sort_order=1),
            CategoryOut(id="cat-promos", name="Promociones", sort_order=2),
        ],
        products=[
            ProductOut(
                id="prd-pierna-muslo",
                sku="PIERNA-MUSLO",
                name="Pierna y muslo",
                category_id="cat-pollo",
                unit="kg",
                active=True,
                prices=[
                    PriceOut(tier="lista", price=Decimal("150.00"), is_default=True),
                    PriceOut(tier="promocion", price=Decimal("130.00"), is_default=False),
                ],
            ),
            ProductOut(
                id="prd-combo-1",
                sku="COMBO-1",
                name="Combo familiar",
                category_id="cat-promos",
                unit="piece",
                active=True,
                prices=[
                    PriceOut(tier="lista", price=Decimal("299.00"), is_default=True),
                ],
            ),
        ],
    )


class FakeCatalogRepository:
    def __init__(self, catalog: CatalogOut | None = None) -> None:
        base = catalog or build_catalog()
        self.catalog = base
        self.catalogs: dict[str, CatalogOut] = {
            branch: build_catalog() for branch in BRANCH_IDS
        }
        self.seeded: object | None = None

    async def get_catalog(
        self, branch_id: str, include_inactive: bool = False
    ) -> CatalogOut:
        catalog = self.catalogs.get(branch_id, self.catalog)
        if include_inactive:
            return catalog
        return catalog.model_copy(
            update={"products": [product for product in catalog.products if product.active]}
        )

    async def update_product(
        self, branch_id: str, product_id: str, update: AdminProductUpdateIn
    ) -> ProductOut | None:
        catalog = self.catalogs.get(branch_id)
        if catalog is None:
            return None
        product = next(
            (item for item in catalog.products if item.id == product_id), None
        )
        if product is None:
            return None

        data = product.model_dump()
        if update.active is not None:
            data["active"] = update.active
        if update.prices is not None:
            data["prices"] = [price.model_dump() for price in update.prices]
        updated = ProductOut.model_validate(data)

        for key, current in list(self.catalogs.items()):
            products = []
            for item in current.products:
                if item.id != product_id:
                    products.append(item)
                else:
                    if key == branch_id:
                        products.append(updated)
                    else:
                        other = item.model_dump()
                        if update.active is not None:
                            other["active"] = update.active
                        products.append(ProductOut.model_validate(other))
            self.catalogs[key] = current.model_copy(
                update={"products": products, "updated_at": datetime.now(UTC)}
            )
        self.catalog = self.catalogs.get("tlaquepaque", self.catalog)
        return updated

    async def seed(self, seed: object) -> None:
        self.seeded = seed


class FakeSaleRepository:
    """Registro en memoria que reproduce idempotencia y aislamiento por sucursal."""

    def __init__(self) -> None:
        self.sales: dict[str, tuple[SyncTicketIn, datetime, str]] = {}
        self.voids: dict[str, tuple[str, datetime]] = {}

    async def record(self, ticket: SyncTicketIn, branch_id: str) -> tuple[bool, datetime]:
        key = str(ticket.client_order_uuid)
        if key in self.sales:
            _ticket, received, existing_branch = self.sales[key]
            if existing_branch != branch_id:
                raise SaleBranchConflict
            return False, received
        received_at = datetime.now(UTC)
        self.sales[key] = (ticket, received_at, branch_id)
        return True, received_at

    async def void(
        self, client_order_uuid: str, reason: str, branch_id: str
    ) -> datetime | None:
        if client_order_uuid not in self.sales:
            return None
        if self.sales[client_order_uuid][2] != branch_id:
            return None
        if client_order_uuid not in self.voids:
            self.voids[client_order_uuid] = (reason, datetime.now(UTC))
        return self.voids[client_order_uuid][1]

    async def list_between(
        self,
        from_date: date,
        to_date: date,
        *,
        branch_id: str | None = None,
        limit: int = 500,
    ) -> list[SaleOut]:
        sales: list[SaleOut] = []
        for key, (ticket, received_at, sale_branch) in self.sales.items():
            if not from_date <= ticket.business_date <= to_date:
                continue
            if branch_id is not None and sale_branch != branch_id:
                continue
            void = self.voids.get(key)
            sales.append(
                SaleOut(
                    client_order_uuid=key,
                    branch_id=sale_branch,
                    sold_at_utc=ticket.sold_at_utc,
                    business_date=ticket.business_date,
                    payment_method=ticket.payment_method,
                    total=ticket.total,
                    status="voided" if void is not None else "confirmed",
                    voided_at_utc=void[1] if void is not None else None,
                    void_reason=void[0] if void is not None else None,
                    received_at=received_at,
                    lines=[
                        SaleLineOut(
                            line_id=line.line_id,
                            product_id=line.product_id,
                            sku=line.sku,
                            name=line.name,
                            category_name=line.category_name,
                            unit=line.unit,
                            quantity=line.quantity,
                            grams=line.grams,
                            price_source=line.price_source,
                            catalog_unit_price=line.catalog_unit_price,
                            unit_price=line.unit_price,
                            line_total=line.line_total,
                        )
                        for line in ticket.lines
                    ],
                )
            )
        sales.sort(key=lambda sale: sale.sold_at_utc, reverse=True)
        return sales[:limit]


class FakeDailyPriceRepository:
    """Guarda hojas diarias por sucursal en memoria."""

    def __init__(self) -> None:
        self.sheets: dict[tuple[str, date], DailyPriceSheetOut] = {}

    async def get_sheet(self, branch_id: str, business_date: date) -> DailyPriceSheetOut:
        return self.sheets.get(
            (branch_id, business_date),
            DailyPriceSheetOut(business_date=business_date, rows=[]),
        )

    async def replace_sheet(
        self, branch_id: str, business_date: date, sheet: DailyPriceSheetIn
    ) -> DailyPriceSheetOut:
        result = DailyPriceSheetOut(
            business_date=business_date,
            rows=[
                DailyPriceRowOut(
                    product_id=row.product_id,
                    unit=row.unit,
                    normal_price=row.normal_price,
                    promotion_price=row.promotion_price,
                    wholesale_price=row.wholesale_price,
                    updated_at_utc=row.updated_at_utc,
                )
                for row in sorted(sheet.rows, key=lambda item: item.product_id)
            ],
        )
        self.sheets[(branch_id, business_date)] = result
        return result


class FakeAuthRepository:
    """Sustituye a PostgreSQL en pruebas de contrato de /auth."""

    def __init__(self) -> None:
        self.credentials = {
            "tlaquepaque": ("clave-tlaquepaque", TLAQUEPAQUE_USER),
            "tere": ("clave-tere", TERE_USER),
            "admin": ("clave-admin", ADMIN_USER),
        }
        self.sessions: dict[str, AuthUser] = {
            "token-tlaquepaque": TLAQUEPAQUE_USER,
            "token-tere": TERE_USER,
            "token-admin": ADMIN_USER,
        }
        self.locked = False
        self.revoked_sessions: list[int | None] = []

    async def login(self, username: str, password: str) -> LoginResult:
        if self.locked:
            return LoginResult(status="locked")
        entry = self.credentials.get(username.strip().lower())
        if entry is None or entry[0] != password:
            return LoginResult(status="invalid")
        user = entry[1]
        token = f"token-{user.username}"
        self.sessions[token] = user
        return LoginResult(
            status="ok",
            token=token,
            expires_at=datetime(2027, 1, 27, tzinfo=UTC),
            user=user,
        )

    async def resolve_session(self, token: str) -> AuthUser | None:
        return self.sessions.get(token)

    async def logout(self, session_id: int | None) -> None:
        self.revoked_sessions.append(session_id)

    async def revoke_user_sessions(self, user_id: int) -> None:
        return None

    async def clear_throttle(self, username: str) -> None:
        return None


@pytest.fixture
def fake_repository() -> FakeCatalogRepository:
    return FakeCatalogRepository()


@pytest.fixture
def fake_daily_price_repository() -> FakeDailyPriceRepository:
    return FakeDailyPriceRepository()


@pytest.fixture
def fake_sale_repository() -> FakeSaleRepository:
    return FakeSaleRepository()


@pytest.fixture
def fake_auth_repository() -> FakeAuthRepository:
    return FakeAuthRepository()


def build_report() -> DailyReportOut:
    return DailyReportOut(
        business_date=date(2026, 11, 14),
        ticket_count=2,
        total=Decimal("641.75"),
        by_payment_method={
            "cash": Decimal("440.00"),
            "card": Decimal("201.75"),
            "transfer": Decimal("0.00"),
        },
        products=[
            ProductReportOut(
                product_id="prd-pollo-asado",
                sku="POLLO-ASADO",
                name="Pollo asado",
                unit="piece",
                pieces=2,
                grams=0,
                total=Decimal("440.00"),
            )
        ],
        categories=[CategoryReportOut(name="Pollo fresco", total=Decimal("641.75"))],
    )


class FakeReportRepository:
    def __init__(self, report: DailyReportOut) -> None:
        self.report = report
        self.requested: date | None = None
        self.requested_branch: str | None | object = ...

    async def daily_report(
        self, business_date: date, branch_id: str | None = None
    ) -> DailyReportOut:
        self.requested = business_date
        self.requested_branch = branch_id
        return self.report


@pytest.fixture
def fake_report_repository() -> FakeReportRepository:
    return FakeReportRepository(build_report())


def _wire_app(
    fake_repository: FakeCatalogRepository,
    fake_sale_repository: FakeSaleRepository,
    fake_report_repository: FakeReportRepository,
    fake_daily_price_repository: FakeDailyPriceRepository,
    fake_auth_repository: FakeAuthRepository,
) -> TestClient:
    app = create_app()
    app.dependency_overrides[get_catalog_repository] = lambda: fake_repository
    app.dependency_overrides[get_admin_repository] = lambda: fake_repository
    app.dependency_overrides[get_sale_repository] = lambda: fake_sale_repository
    app.dependency_overrides[get_report_repository] = lambda: fake_report_repository
    app.dependency_overrides[get_daily_price_repository] = lambda: fake_daily_price_repository
    app.dependency_overrides[get_auth_repository] = lambda: fake_auth_repository
    app.dependency_overrides[get_active_branch_ids] = lambda: set(BRANCH_IDS)
    app.dependency_overrides[check_database] = lambda: "ok"
    return TestClient(app)


@pytest.fixture
def client(
    fake_repository: FakeCatalogRepository,
    fake_sale_repository: FakeSaleRepository,
    fake_report_repository: FakeReportRepository,
    fake_daily_price_repository: FakeDailyPriceRepository,
    fake_auth_repository: FakeAuthRepository,
) -> Iterator[TestClient]:
    """Cliente autenticado como Tlaquepaque por defecto."""
    test_client = _wire_app(
        fake_repository,
        fake_sale_repository,
        fake_report_repository,
        fake_daily_price_repository,
        fake_auth_repository,
    )
    test_client.app.dependency_overrides[get_current_user] = lambda: TLAQUEPAQUE_USER
    with test_client:
        yield test_client


@pytest.fixture
def anonymous_client(
    fake_repository: FakeCatalogRepository,
    fake_sale_repository: FakeSaleRepository,
    fake_report_repository: FakeReportRepository,
    fake_daily_price_repository: FakeDailyPriceRepository,
    fake_auth_repository: FakeAuthRepository,
) -> Iterator[TestClient]:
    """Cliente sin override de identidad: exige Bearer real."""
    test_client = _wire_app(
        fake_repository,
        fake_sale_repository,
        fake_report_repository,
        fake_daily_price_repository,
        fake_auth_repository,
    )
    with test_client:
        yield test_client


@pytest.fixture
def secured_client(client: TestClient) -> Iterator[TestClient]:
    """Compatibilidad: cliente autenticado de Tlaquepaque."""
    yield client
