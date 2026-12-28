"""Login, logout y sesión actual."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import get_auth_repository, get_current_user
from app.repositories.auth import SqlAuthRepository
from app.schemas.auth import BranchOut, LoginIn, LoginOut, LogoutOut, SessionUserOut
from app.security import AuthUser

router = APIRouter(prefix="/auth", tags=["autenticación"])


def _user_out(user: AuthUser) -> SessionUserOut:
    branch = None
    if (
        user.branch_id is not None
        and user.branch_name is not None
        and user.branch_address is not None
    ):
        branch = BranchOut(
            id=user.branch_id, name=user.branch_name, address=user.branch_address
        )
    return SessionUserOut(
        username=user.username,
        role=user.role,  # type: ignore[arg-type]
        branch_id=user.branch_id,
        branch=branch,
    )


@router.post("/login", response_model=LoginOut)
async def login(
    payload: LoginIn,
    repository: Annotated[SqlAuthRepository, Depends(get_auth_repository)],
) -> LoginOut:
    result = await repository.login(payload.username, payload.password)
    if result.status == "locked":
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Demasiados intentos. Intenta de nuevo más tarde.",
        )
    if (
        result.status != "ok"
        or result.user is None
        or result.token is None
        or result.expires_at is None
    ):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Usuario o contraseña incorrectos")
    return LoginOut(
        token=result.token,
        expires_at=result.expires_at,
        user=_user_out(result.user),
    )


@router.post("/logout", response_model=LogoutOut)
async def logout(
    user: Annotated[AuthUser, Depends(get_current_user)],
    repository: Annotated[SqlAuthRepository, Depends(get_auth_repository)],
) -> LogoutOut:
    await repository.logout(user.session_id)
    return LogoutOut()


@router.get("/me", response_model=SessionUserOut)
async def me(user: Annotated[AuthUser, Depends(get_current_user)]) -> SessionUserOut:
    return _user_out(user)
