"""Persistencia idempotente y consulta de las ventas por sucursal."""

from datetime import UTC, date, datetime

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.sale import Sale, SaleLine
from app.schemas.sales import SaleLineOut, SaleOut
from app.schemas.sync import SyncTicketIn

_HISTORY_LIMIT = 500


class SaleBranchConflict(Exception):
    """El UUID ya pertenece a otra sucursal; no se revela ni se reasigna."""


class SqlSaleRepository:
    """Inserta una venta y sus líneas; el UUID del cliente evita duplicados."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def record(self, ticket: SyncTicketIn, branch_id: str) -> tuple[bool, datetime]:
        """Devuelve `(creada, received_at)`; un reenvío de otra sucursal es conflicto."""
        client_order_uuid = str(ticket.client_order_uuid)
        sale_stmt = (
            insert(Sale)
            .values(
                client_order_uuid=client_order_uuid,
                branch_id=branch_id,
                schema_version=ticket.schema_version,
                sold_at_utc=ticket.sold_at_utc,
                business_date=ticket.business_date,
                payment_method=ticket.payment_method,
                total=ticket.total,
                catalog_updated_at=ticket.catalog_updated_at,
            )
            .on_conflict_do_nothing(index_elements=[Sale.client_order_uuid])
            .returning(Sale.received_at)
        )
        received_at = (await self._session.execute(sale_stmt)).scalar_one_or_none()

        if received_at is None:
            await self._session.rollback()
            existing = await self._session.get(Sale, client_order_uuid)
            if existing is None:
                raise RuntimeError("la venta no se pudo leer después del conflicto")
            if existing.branch_id != branch_id:
                raise SaleBranchConflict
            return False, existing.received_at

        await self._session.execute(
            insert(SaleLine),
            [
                {
                    "client_order_uuid": client_order_uuid,
                    "line_id": line.line_id,
                    "product_id": line.product_id,
                    "sku": line.sku,
                    "name": line.name,
                    "category_name": line.category_name,
                    "unit": line.unit,
                    "quantity": line.quantity,
                    "grams": line.grams,
                    "price_source": line.price_source,
                    "catalog_unit_price": line.catalog_unit_price,
                    "unit_price": line.unit_price,
                    "line_total": line.line_total,
                }
                for line in ticket.lines
            ],
        )
        await self._session.commit()
        return True, received_at

    async def void(
        self, client_order_uuid: str, reason: str, branch_id: str
    ) -> datetime | None:
        """Marca una venta de la sucursal como anulada; repetir no cambia la fecha."""
        sale = await self._session.get(Sale, client_order_uuid)
        if sale is None or sale.branch_id != branch_id:
            return None
        if sale.voided_at_utc is None:
            sale.voided_at_utc = datetime.now(UTC)
            sale.void_reason = reason
            await self._session.commit()
        return sale.voided_at_utc

    async def list_between(
        self,
        from_date: date,
        to_date: date,
        *,
        branch_id: str | None = None,
        limit: int = _HISTORY_LIMIT,
    ) -> list[SaleOut]:
        """Ventas sincronizadas del rango; `branch_id=None` es el consolidado admin."""
        statement = (
            select(Sale)
            .where(Sale.business_date.between(from_date, to_date))
            .options(selectinload(Sale.lines))
            .order_by(Sale.sold_at_utc.desc())
            .limit(limit)
        )
        if branch_id is not None:
            statement = statement.where(Sale.branch_id == branch_id)
        sales = (await self._session.scalars(statement)).all()
        return [self._sale_out(sale) for sale in sales]

    @staticmethod
    def _sale_out(sale: Sale) -> SaleOut:
        return SaleOut(
            client_order_uuid=sale.client_order_uuid,
            branch_id=sale.branch_id,
            sold_at_utc=sale.sold_at_utc,
            business_date=sale.business_date,
            payment_method=sale.payment_method,  # type: ignore[arg-type]
            total=sale.total,
            status="voided" if sale.voided_at_utc is not None else "confirmed",
            voided_at_utc=sale.voided_at_utc,
            void_reason=sale.void_reason,
            received_at=sale.received_at,
            lines=[
                SaleLineOut(
                    line_id=line.line_id,
                    product_id=line.product_id,
                    sku=line.sku,
                    name=line.name,
                    category_name=line.category_name,
                    unit=line.unit,  # type: ignore[arg-type]
                    quantity=line.quantity,
                    grams=line.grams,
                    price_source=line.price_source,  # type: ignore[arg-type]
                    catalog_unit_price=line.catalog_unit_price,
                    unit_price=line.unit_price,
                    line_total=line.line_total,
                )
                for line in sale.lines
            ],
        )
