"""Respaldo automático de la hoja de precios del día por sucursal."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import branch_scope_required
from app.db import get_session
from app.repositories.daily_prices import SqlDailyPriceRepository
from app.schemas.daily_prices import DailyPriceSheetIn, DailyPriceSheetOut
from app.security import BranchScope

router = APIRouter(tags=["precios del día"])


def get_daily_price_repository(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> SqlDailyPriceRepository:
    """Dependencia inyectable para los tests de contrato."""
    return SqlDailyPriceRepository(session)


@router.get("/daily-prices/{business_date}", response_model=DailyPriceSheetOut)
async def read_daily_prices(
    business_date: date,
    scope: Annotated[BranchScope, Depends(branch_scope_required)],
    repository: Annotated[SqlDailyPriceRepository, Depends(get_daily_price_repository)],
) -> DailyPriceSheetOut:
    """Devuelve la hoja respaldada de la fecha en la sucursal activa."""
    return await repository.get_sheet(scope.branch_id or "", business_date)


@router.put("/daily-prices/{business_date}", response_model=DailyPriceSheetOut)
async def save_daily_prices(
    business_date: date,
    sheet: DailyPriceSheetIn,
    scope: Annotated[BranchScope, Depends(branch_scope_required)],
    repository: Annotated[SqlDailyPriceRepository, Depends(get_daily_price_repository)],
) -> DailyPriceSheetOut:
    """Reemplaza la hoja completa de la fecha en la sucursal activa."""
    return await repository.replace_sheet(scope.branch_id or "", business_date, sheet)
