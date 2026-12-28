"""Reporte diario de ventas sincronizadas por sucursal o consolidado admin."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import branch_scope_optional
from app.db import get_session
from app.repositories.reports import SqlReportRepository
from app.schemas.reports import DailyReportOut
from app.security import BranchScope

router = APIRouter(tags=["reportes"])


def get_report_repository(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> SqlReportRepository:
    """Dependencia inyectable: los tests de contrato la reemplazan sin base de datos."""
    return SqlReportRepository(session)


@router.get("/reports/daily", response_model=DailyReportOut)
async def daily_report(
    business_date: date,
    scope: Annotated[BranchScope, Depends(branch_scope_optional)],
    repository: Annotated[SqlReportRepository, Depends(get_report_repository)],
) -> DailyReportOut:
    return await repository.daily_report(business_date, scope.branch_id)
