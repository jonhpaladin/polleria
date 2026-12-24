"""Contrato de respaldo automático de precios del día."""

from datetime import UTC, date, datetime
from decimal import Decimal

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    field_serializer,
    field_validator,
    model_validator,
)

from app.schemas.catalog import Unit
from app.schemas.sync import Money

MAX_DAILY_PRICE = Decimal("300.00")


class DailyPriceRowIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: str = Field(min_length=1, max_length=64)
    unit: Unit
    normal_price: Money
    promotion_price: Money | None = None
    wholesale_price: Money | None = None
    updated_at_utc: AwareDatetime

    @field_validator("normal_price", "promotion_price", "wholesale_price")
    @classmethod
    def _validate_max_price(cls, value: Decimal | None) -> Decimal | None:
        if value is not None and value > MAX_DAILY_PRICE:
            raise ValueError("el precio máximo es $300.00")
        return value


class DailyPriceSheetIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    rows: list[DailyPriceRowIn] = Field(min_length=1, max_length=200)

    @model_validator(mode="after")
    def _unique_products(self) -> "DailyPriceSheetIn":
        products = [row.product_id for row in self.rows]
        if len(products) != len(set(products)):
            raise ValueError("un producto no puede repetirse en la hoja del día")
        return self


class DailyPriceRowOut(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: str
    unit: Unit
    normal_price: Decimal
    promotion_price: Decimal | None
    wholesale_price: Decimal | None
    updated_at_utc: datetime

    @field_serializer("normal_price", "promotion_price", "wholesale_price", when_used="json")
    def _serialize_money(self, value: Decimal | None) -> str | None:
        return None if value is None else format(value, ".2f")

    @field_serializer("updated_at_utc", when_used="json")
    def _serialize_date(self, value: datetime) -> str:
        if value.tzinfo is None:
            value = value.replace(tzinfo=UTC)
        return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


class DailyPriceSheetOut(BaseModel):
    model_config = ConfigDict(extra="forbid")

    business_date: date
    rows: list[DailyPriceRowOut]
