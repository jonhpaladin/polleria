"""Respaldo automático de la hoja de precios del día."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.repositories.daily_prices import SqlDailyPriceRepository
from app.schemas.daily_prices import DailyPriceSheetIn, DailyPriceSheetOut

router = APIRouter(tags=["precios del día"])


def get_daily_price_repository(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> SqlDailyPriceRepository:
    """Dependencia inyectable para los tests de contrato."""
    return SqlDailyPriceRepository(session)


@router.get("/daily-prices/{business_date}", response_model=DailyPriceSheetOut)
async def read_daily_prices(
    business_date: date,
    repository: Annotated[SqlDailyPriceRepository, Depends(get_daily_price_repository)],
) -> DailyPriceSheetOut:
    """Devuelve la hoja respaldada de la fecha; vacía si aún no existe."""
    return await repository.get_sheet(business_date)


@router.put("/daily-prices/{business_date}", response_model=DailyPriceSheetOut)
async def save_daily_prices(
    business_date: date,
    sheet: DailyPriceSheetIn,
    repository: Annotated[SqlDailyPriceRepository, Depends(get_daily_price_repository)],
) -> DailyPriceSheetOut:
    """Reemplaza la hoja completa de la fecha (última escritura gana)."""
    return await repository.replace_sheet(business_date, sheet)
