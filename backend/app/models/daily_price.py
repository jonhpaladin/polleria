"""Modelo del respaldo automático de precios del día."""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, Numeric, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.catalog import Base


class DailyPriceRow(Base):
    """Hoja diaria de un producto; una fila por fecha y producto."""

    __tablename__ = "daily_prices"
    __table_args__ = (
        CheckConstraint("unit IN ('piece','kg')", name="daily_prices_unit_valid"),
        CheckConstraint(
            "normal_price > 0 AND (promotion_price IS NULL OR promotion_price > 0) "
            "AND (wholesale_price IS NULL OR wholesale_price > 0)",
            name="daily_prices_prices_positive",
        ),
    )

    branch_id: Mapped[str] = mapped_column(
        Text, ForeignKey("branches.id", ondelete="RESTRICT"), primary_key=True
    )
    business_date: Mapped[date] = mapped_column(Date, primary_key=True)
    product_id: Mapped[str] = mapped_column(Text, primary_key=True)
    unit: Mapped[str] = mapped_column(Text, nullable=False)
    normal_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    promotion_price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    wholesale_price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    updated_at_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
