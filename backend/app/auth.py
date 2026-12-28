"""Dependencias de autenticación y autorización por sucursal."""

from typing import Annotated

from fastapi import Depends, Header, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.models.branch import Branch
from app.repositories.auth import SqlAuthRepository
from app.security import AuthUser, BranchScope


def get_auth_repository(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> SqlAuthRepository:
    """Dependencia inyectable para los tests de contrato."""
    return SqlAuthRepository(session)


async def get_current_user(
    repository: Annotated[SqlAuthRepository, Depends(get_auth_repository)],
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> AuthUser:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Sesión requerida",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = authorization[7:].strip()
    if not token:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sesión requerida")
    user = await repository.resolve_session(token)
    if user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Sesión inválida o vencida",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


async def require_branch_user(
    user: Annotated[AuthUser, Depends(get_current_user)],
) -> AuthUser:
    if user.role != "branch" or user.branch_id is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo disponible para usuarios de sucursal")
    return user


async def get_active_branch_ids(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> set[str]:
    rows = await session.scalars(select(Branch.id).where(Branch.active.is_(True)))
    return set(rows)


def _resolve_scope(
    user: AuthUser,
    branch_id: str | None,
    active_branch_ids: set[str],
    *,
    admin_optional: bool,
) -> BranchScope:
    if user.role == "branch":
        if branch_id is not None:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN, "No puedes seleccionar una sucursal distinta"
            )
        if user.branch_id is None or user.branch_id not in active_branch_ids:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Sucursal inactiva")
        return BranchScope(user=user, branch_id=user.branch_id)

    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Rol no autorizado")
    if branch_id is None:
        if admin_optional:
            return BranchScope(user=user, branch_id=None)
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Elige una sucursal")
    if branch_id not in active_branch_ids:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Sucursal no encontrada")
    return BranchScope(user=user, branch_id=branch_id)


async def branch_scope_required(
    user: Annotated[AuthUser, Depends(get_current_user)],
    active_branch_ids: Annotated[set[str], Depends(get_active_branch_ids)],
    branch_id: Annotated[str | None, Query()] = None,
) -> BranchScope:
    """Sucursal obligatoria: propia para sucursal, explícita para admin."""
    return _resolve_scope(user, branch_id, active_branch_ids, admin_optional=False)


async def branch_scope_optional(
    user: Annotated[AuthUser, Depends(get_current_user)],
    active_branch_ids: Annotated[set[str], Depends(get_active_branch_ids)],
    branch_id: Annotated[str | None, Query()] = None,
) -> BranchScope:
    """Ventas/reportes: admin puede omitir `branch_id` para ver el consolidado."""
    return _resolve_scope(user, branch_id, active_branch_ids, admin_optional=True)
