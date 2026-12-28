"""Contratos de consulta y anulación de ventas sincronizadas."""

from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, field_validator

from app.schemas.catalog import Unit
from app.schemas.sync import PaymentMethod, PriceSource


def _serialize_utc(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=UTC)
    return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


class VoidSaleIn(BaseModel):
    """Motivo capturado por el mostrador; se guarda tal cual, sin el PIN."""

    model_config = ConfigDict(extra="forbid")

    reason: str = Field(min_length=3, max_length=200)

    @field_validator("reason")
    @classmethod
    def _trim_reason(cls, value: str) -> str:
        trimmed = value.strip()
        if len(trimmed) < 3:
            raise ValueError("el motivo debe tener al menos 3 caracteres")
        return trimmed


class VoidSaleOut(BaseModel):
    """Resultado idempotente de la anulación."""

    model_config = ConfigDict(extra="forbid")

    client_order_uuid: str
    status: Literal["voided"] = "voided"
    voided_at_utc: datetime

    @field_serializer("voided_at_utc", when_used="json")
    def _serialize_voided_at(self, value: datetime) -> str:
        return _serialize_utc(value)


class SaleLineOut(BaseModel):
    """Línea sincronizada; el dinero viaja como string de dos decimales."""

    model_config = ConfigDict(extra="forbid")

    line_id: str
    product_id: str
    sku: str
    name: str
    category_name: str
    unit: Unit
    quantity: int
    grams: int | None
    price_source: PriceSource
    catalog_unit_price: Decimal
    unit_price: Decimal
    line_total: Decimal

    @field_serializer(
        "catalog_unit_price", "unit_price", "line_total", when_used="json"
    )
    def _serialize_money(self, value: Decimal) -> str:
        return format(value, ".2f")


class SaleOut(BaseModel):
    """Venta sincronizada tal como se consulta desde el historial remoto."""

    model_config = ConfigDict(extra="forbid")

    client_order_uuid: str
    branch_id: str
    sold_at_utc: datetime
    business_date: date
    payment_method: PaymentMethod
    total: Decimal
    status: Literal["confirmed", "voided"]
    voided_at_utc: datetime | None
    void_reason: str | None
    received_at: datetime
    lines: list[SaleLineOut]

    @field_serializer("sold_at_utc", "voided_at_utc", "received_at", when_used="json")
    def _serialize_dates(self, value: datetime | None) -> str | None:
        return None if value is None else _serialize_utc(value)

    @field_serializer("total", when_used="json")
    def _serialize_total(self, value: Decimal) -> str:
        return format(value, ".2f")


class SaleHistoryOut(BaseModel):
    """Respuesta de `GET /sales` para un rango de días de negocio."""

    model_config = ConfigDict(extra="forbid")

    sales: list[SaleOut]
