"""Alta y reset de contraseña de usuarios; nunca guarda credenciales en el repo.

Uso:
    python -m app.scripts.manage_users --username tlaquepaque --role branch \
        --branch tlaquepaque

La contraseña se lee de `POLLERIA_USER_PASSWORD` o se pide por consola sin eco.
Un reset revoca todas las sesiones del usuario.
"""

import argparse
import asyncio
import getpass
import os

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_sessionmaker
from app.models.branch import Branch
from app.models.user import User
from app.repositories.auth import SqlAuthRepository
from app.security import hash_password, normalize_username

ENV_PASSWORD = "POLLERIA_USER_PASSWORD"


async def set_user_password(
    session: AsyncSession,
    *,
    username: str,
    password: str,
    role: str,
    branch_id: str | None = None,
) -> User:
    normalized = normalize_username(username)
    if role not in {"branch", "admin"}:
        raise ValueError("El rol debe ser branch o admin")
    if role == "branch":
        if not branch_id:
            raise ValueError("Un usuario de sucursal necesita branch_id")
        branch = await session.get(Branch, branch_id)
        if branch is None:
            raise ValueError(f"La sucursal {branch_id} no existe")
    elif branch_id is not None:
        raise ValueError("admin no debe tener sucursal")

    password_hash = hash_password(password)
    user = await session.scalar(select(User).where(User.username == normalized))
    if user is None:
        user = User(
            username=normalized,
            password_hash=password_hash,
            role=role,
            branch_id=branch_id,
            active=True,
        )
        session.add(user)
    else:
        user.password_hash = password_hash
        user.role = role
        user.branch_id = branch_id
        user.active = True
        await session.flush()
        await SqlAuthRepository(session).revoke_user_sessions(user.id)

    await session.commit()
    await session.refresh(user)
    return user


def _password_from_source() -> str:
    from_env = os.environ.get(ENV_PASSWORD)
    if from_env:
        return from_env
    first = getpass.getpass("Contraseña: ")
    second = getpass.getpass("Confirmar contraseña: ")
    if first != second:
        raise SystemExit("Las contraseñas no coinciden")
    return first


async def _main(args: argparse.Namespace) -> None:
    password = args.password or _password_from_source()
    async with get_sessionmaker()() as session:
        user = await set_user_password(
            session,
            username=args.username,
            password=password,
            role=args.role,
            branch_id=args.branch,
        )
    print(f"Usuario {user.username} actualizado ({user.role}); sesiones reiniciadas.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Alta/reset de usuarios del POS")
    parser.add_argument("--username", required=True)
    parser.add_argument("--role", choices=("branch", "admin"), required=True)
    parser.add_argument("--branch", choices=("tere", "tlaquepaque", "zapopan"), default=None)
    parser.add_argument(
        "--password",
        default=None,
        help="Evítalo en producción; usa POLLERIA_USER_PASSWORD o la consola.",
    )
    asyncio.run(_main(parser.parse_args()))


if __name__ == "__main__":
    main()
