"""Consulta y anulación de ventas sincronizadas."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import branch_scope_optional, require_branch_user
from app.repositories.sales import SqlSaleRepository
from app.routers.sync import get_sale_repository
from app.schemas.sales import SaleHistoryOut, VoidSaleIn, VoidSaleOut
from app.security import AuthUser, BranchScope

router = APIRouter(tags=["ventas"])


@router.get("/sales", response_model=SaleHistoryOut)
async def list_sales(
    from_date: Annotated[date, Query(alias="from")],
    to_date: Annotated[date, Query(alias="to")],
    scope: Annotated[BranchScope, Depends(branch_scope_optional)],
    repository: Annotated[SqlSaleRepository, Depends(get_sale_repository)],
) -> SaleHistoryOut:
    """Lista ventas del rango; sucursal solo ve la suya y admin puede consolidar."""
    if from_date > to_date:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "La fecha inicial no puede ser mayor que la final",
        )
    return SaleHistoryOut(
        sales=await repository.list_between(
            from_date, to_date, branch_id=scope.branch_id
        )
    )


@router.post("/sales/{client_order_uuid}/void", response_model=VoidSaleOut)
async def void_sale(
    client_order_uuid: str,
    payload: VoidSaleIn,
    user: Annotated[AuthUser, Depends(require_branch_user)],
    repository: Annotated[SqlSaleRepository, Depends(get_sale_repository)],
) -> VoidSaleOut:
    voided_at = await repository.void(
        client_order_uuid, payload.reason, user.branch_id or ""
    )
    if voided_at is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Venta no encontrada")
    return VoidSaleOut(client_order_uuid=client_order_uuid, voided_at_utc=voided_at)
