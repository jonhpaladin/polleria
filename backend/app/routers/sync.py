"""Endpoint de sincronización de ventas por sucursal."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_branch_user
from app.db import get_session
from app.repositories.sales import SaleBranchConflict, SqlSaleRepository
from app.schemas.sync import SyncOut, SyncTicketIn
from app.security import AuthUser

router = APIRouter(tags=["sincronización"])


def get_sale_repository(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> SqlSaleRepository:
    """Dependencia inyectable: los tests de contrato la reemplazan sin base de datos."""
    return SqlSaleRepository(session)


@router.post("/sync", response_model=SyncOut)
async def sync_ticket(
    ticket: SyncTicketIn,
    response: Response,
    user: Annotated[AuthUser, Depends(require_branch_user)],
    repository: Annotated[SqlSaleRepository, Depends(get_sale_repository)],
) -> SyncOut:
    try:
        created, received_at = await repository.record(ticket, user.branch_id or "")
    except SaleBranchConflict as error:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "La orden ya existe en otra sucursal",
        ) from error
    response.status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
    return SyncOut(
        client_order_uuid=str(ticket.client_order_uuid),
        status="created" if created else "duplicate",
        received_at=received_at,
    )
