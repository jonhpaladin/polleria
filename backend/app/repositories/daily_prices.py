"""Persistencia del respaldo automático de precios del día."""

from datetime import date

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.daily_price import DailyPriceRow
from app.schemas.daily_prices import DailyPriceRowOut, DailyPriceSheetIn, DailyPriceSheetOut


class SqlDailyPriceRepository:
    """Guarda/consulta una hoja diaria completa por fecha de negocio."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_sheet(self, business_date: date) -> DailyPriceSheetOut:
        rows = (
            await self._session.scalars(
                select(DailyPriceRow)
                .where(DailyPriceRow.business_date == business_date)
                .order_by(DailyPriceRow.product_id)
            )
        ).all()
        return self._sheet_out(business_date, rows)

    async def replace_sheet(
        self, business_date: date, sheet: DailyPriceSheetIn
    ) -> DailyPriceSheetOut:
        await self._session.execute(
            delete(DailyPriceRow).where(DailyPriceRow.business_date == business_date)
        )
        self._session.add_all(
            [
                DailyPriceRow(
                    business_date=business_date,
                    product_id=row.product_id,
                    unit=row.unit,
                    normal_price=row.normal_price,
                    promotion_price=row.promotion_price,
                    wholesale_price=row.wholesale_price,
                    updated_at_utc=row.updated_at_utc,
                )
                for row in sheet.rows
            ]
        )
        await self._session.commit()
        return await self.get_sheet(business_date)

    @staticmethod
    def _sheet_out(business_date: date, rows: list[DailyPriceRow]) -> DailyPriceSheetOut:
        return DailyPriceSheetOut(
            business_date=business_date,
            rows=[
                DailyPriceRowOut(
                    product_id=row.product_id,
                    unit=row.unit,  # type: ignore[arg-type]
                    normal_price=row.normal_price,
                    promotion_price=row.promotion_price,
                    wholesale_price=row.wholesale_price,
                    updated_at_utc=row.updated_at_utc,
                )
                for row in rows
            ],
        )
