"""Persistencia de usuarios, sesiones y límite de intentos de login."""

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Literal

from sqlalchemy import delete, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.branch import Branch
from app.models.session import AuthSession, LoginThrottle
from app.models.user import User
from app.security import (
    DUMMY_PASSWORD_HASH,
    LOGIN_LOCK_SECONDS,
    MAX_LOGIN_ATTEMPTS,
    SESSION_DAYS,
    AuthUser,
    hash_token,
    login_window_expired,
    new_session_token,
    normalize_username,
    throttle_key,
    verify_password,
)


@dataclass(frozen=True)
class LoginResult:
    status: Literal["ok", "invalid", "locked"]
    token: str | None = None
    expires_at: datetime | None = None
    user: AuthUser | None = None


class SqlAuthRepository:
    """Login con scrypt, sesiones opacas y rate limit en PostgreSQL."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def login(self, username: str, password: str) -> LoginResult:
        normalized = normalize_username(username)
        now = datetime.now(UTC)
        key = throttle_key(normalized)

        throttle = await self._session.scalar(
            select(LoginThrottle).where(LoginThrottle.key == key).with_for_update()
        )
        if throttle is not None and throttle.locked_until is not None:
            if throttle.locked_until > now:
                await self._session.rollback()
                return LoginResult(status="locked")

        user = await self._session.scalar(select(User).where(User.username == normalized))
        branch: Branch | None = None
        if user is not None and user.branch_id is not None:
            branch = await self._session.get(Branch, user.branch_id)

        stored_hash = user.password_hash if user is not None else DUMMY_PASSWORD_HASH
        password_ok = verify_password(password, stored_hash)
        allowed = (
            user is not None
            and user.active
            and password_ok
            and (
                user.role == "admin"
                or (branch is not None and branch.active)
            )
        )

        if not allowed:
            await self._record_failure(key, throttle, now)
            await self._session.commit()
            return LoginResult(status="invalid")

        assert user is not None
        if throttle is not None:
            await self._session.delete(throttle)

        token = new_session_token()
        expires_at = now + timedelta(days=SESSION_DAYS)
        auth_session = AuthSession(
            token_hash=hash_token(token),
            user_id=user.id,
            created_at=now,
            expires_at=expires_at,
        )
        self._session.add(auth_session)
        await self._session.commit()
        await self._session.refresh(auth_session)

        return LoginResult(
            status="ok",
            token=token,
            expires_at=expires_at,
            user=AuthUser(
                user_id=user.id,
                username=user.username,
                role=user.role,
                branch_id=user.branch_id,
                branch_name=branch.name if branch is not None else None,
                branch_address=branch.address if branch is not None else None,
                session_id=auth_session.id,
            ),
        )

    async def _record_failure(
        self, key: str, throttle: LoginThrottle | None, now: datetime
    ) -> None:
        if throttle is None:
            # Inserción atómica: si otro proceso creó la fila primero, se relee con lock.
            inserted = await self._session.scalar(
                insert(LoginThrottle)
                .values(
                    key=key,
                    failed_count=1,
                    window_started_at=now,
                    locked_until=None,
                )
                .on_conflict_do_nothing(index_elements=[LoginThrottle.key])
                .returning(LoginThrottle.key)
            )
            if inserted is not None:
                return
            throttle = await self._session.scalar(
                select(LoginThrottle)
                .where(LoginThrottle.key == key)
                .with_for_update()
            )
            if throttle is None:
                return
        if throttle.locked_until is not None and throttle.locked_until <= now:
            throttle.locked_until = None
        if login_window_expired(throttle.window_started_at, now):
            throttle.failed_count = 1
            throttle.window_started_at = now
            throttle.locked_until = None
            return
        throttle.failed_count += 1
        if throttle.failed_count >= MAX_LOGIN_ATTEMPTS:
            throttle.failed_count = 0
            throttle.window_started_at = now
            throttle.locked_until = now + timedelta(seconds=LOGIN_LOCK_SECONDS)

    async def resolve_session(self, token: str) -> AuthUser | None:
        now = datetime.now(UTC)
        row = (
            await self._session.execute(
                select(AuthSession, User, Branch)
                .join(User, User.id == AuthSession.user_id)
                .outerjoin(Branch, Branch.id == User.branch_id)
                .where(AuthSession.token_hash == hash_token(token))
                .where(AuthSession.revoked_at.is_(None))
                .where(AuthSession.expires_at > now)
                .where(User.active.is_(True))
            )
        ).first()
        if row is None:
            return None
        auth_session, user, branch = row
        if user.role == "branch" and (branch is None or not branch.active):
            return None
        return AuthUser(
            user_id=user.id,
            username=user.username,
            role=user.role,
            branch_id=user.branch_id,
            branch_name=branch.name if branch is not None else None,
            branch_address=branch.address if branch is not None else None,
            session_id=auth_session.id,
        )

    async def logout(self, session_id: int | None) -> None:
        if session_id is None:
            return
        await self._session.execute(
            update(AuthSession)
            .where(AuthSession.id == session_id, AuthSession.revoked_at.is_(None))
            .values(revoked_at=datetime.now(UTC))
        )
        await self._session.commit()

    async def revoke_user_sessions(self, user_id: int) -> None:
        await self._session.execute(
            update(AuthSession)
            .where(AuthSession.user_id == user_id, AuthSession.revoked_at.is_(None))
            .values(revoked_at=datetime.now(UTC))
        )

    async def clear_throttle(self, username: str) -> None:
        await self._session.execute(
            delete(LoginThrottle).where(LoginThrottle.key == throttle_key(username))
        )
