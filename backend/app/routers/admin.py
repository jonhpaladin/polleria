"""Administración del catálogo: precios por sucursal y estado global."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import branch_scope_required
from app.db import get_session
from app.repositories.catalog import SqlCatalogRepository
from app.schemas.admin import AdminProductUpdateIn
from app.schemas.catalog import CatalogOut, ProductOut
from app.security import BranchScope

router = APIRouter(
    prefix="/admin",
    tags=["administración"],
)


def get_admin_repository(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> SqlCatalogRepository:
    """Dependencia inyectable para los tests de contrato."""
    return SqlCatalogRepository(session)


@router.get("/catalog", response_model=CatalogOut)
async def read_admin_catalog(
    scope: Annotated[BranchScope, Depends(branch_scope_required)],
    repository: Annotated[SqlCatalogRepository, Depends(get_admin_repository)],
) -> CatalogOut:
    """Catálogo completo de la sucursal, incluidos los productos inactivos."""
    return await repository.get_catalog(scope.branch_id or "", include_inactive=True)


@router.put("/products/{product_id}", response_model=ProductOut)
async def update_admin_product(
    product_id: str,
    update: AdminProductUpdateIn,
    scope: Annotated[BranchScope, Depends(branch_scope_required)],
    repository: Annotated[SqlCatalogRepository, Depends(get_admin_repository)],
) -> ProductOut:
    """Reemplaza precios de la sucursal; solo admin cambia el estado global."""
    if update.active is not None and scope.user.role != "admin":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Solo el administrador puede cambiar el estado de un producto",
        )
    product = await repository.update_product(
        scope.branch_id or "", product_id, update
    )
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")
    return product
