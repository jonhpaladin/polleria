"""Autenticación por sesión: login, logout, me y primitivas de seguridad."""

from fastapi.testclient import TestClient

from app.security import (
    hash_password,
    hash_token,
    new_session_token,
    normalize_username,
    throttle_key,
    verify_password,
)
from tests.conftest import FakeAuthRepository


def test_password_hash_roundtrip_and_rejects_wrong_password() -> None:
    stored = hash_password("clave-segura-123")

    assert stored.startswith("scrypt$")
    assert "clave-segura-123" not in stored
    assert verify_password("clave-segura-123", stored) is True
    assert verify_password("otra-clave", stored) is False
    assert verify_password("x", "hash-corrupto") is False


def test_tokens_are_random_opaque_and_hashed_for_storage() -> None:
    first = new_session_token()
    second = new_session_token()

    assert first != second
    assert len(first) >= 32
    assert hash_token(first) != first
    assert hash_token(first) == hash_token(first)
    assert hash_token(first) != hash_token(second)


def test_throttle_key_normalizes_username_without_storing_it() -> None:
    assert normalize_username("  Tlaquepaque ") == "tlaquepaque"
    assert throttle_key("Tlaquepaque") == throttle_key("tlaquepaque")
    assert "tlaquepaque" not in throttle_key("tlaquepaque")


def test_business_routes_require_session(anonymous_client: TestClient) -> None:
    protected = [
        ("get", "/catalog"),
        ("get", "/admin/catalog"),
        ("get", "/daily-prices/2026-12-28"),
        ("get", "/reports/daily?business_date=2026-12-28"),
        ("get", "/sales?from=2026-12-28&to=2026-12-28"),
        ("post", "/sync"),
        ("post", "/sales/11111111-1111-4111-8111-111111111111/void"),
        ("get", "/auth/me"),
        ("post", "/auth/logout"),
    ]
    for method, path in protected:
        kwargs = {"json": {}} if method == "post" else {}
        response = getattr(anonymous_client, method)(path, **kwargs)
        assert response.status_code == 401, path


def test_login_returns_token_and_branch_info(anonymous_client: TestClient) -> None:
    response = anonymous_client.post(
        "/auth/login",
        json={"username": " Tlaquepaque ", "password": "clave-tlaquepaque"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token"]
    assert body["expires_at"].endswith("Z")
    assert body["user"] == {
        "username": "tlaquepaque",
        "role": "branch",
        "branch_id": "tlaquepaque",
        "branch": {"id": "tlaquepaque", "name": "Tlaquepaque", "address": "Porvenir 275"},
    }


def test_login_admin_has_no_branch(anonymous_client: TestClient) -> None:
    response = anonymous_client.post(
        "/auth/login", json={"username": "admin", "password": "clave-admin"}
    )

    assert response.status_code == 200
    assert response.json()["user"] == {
        "username": "admin",
        "role": "admin",
        "branch_id": None,
        "branch": None,
    }


def test_login_failure_is_generic_and_locked_returns_429(
    anonymous_client: TestClient, fake_auth_repository: FakeAuthRepository
) -> None:
    wrong_user = anonymous_client.post(
        "/auth/login", json={"username": "nadie", "password": "x"}
    )
    wrong_password = anonymous_client.post(
        "/auth/login", json={"username": "tere", "password": "incorrecta"}
    )
    assert wrong_user.status_code == 401
    assert wrong_password.status_code == 401
    assert wrong_user.json()["detail"] == wrong_password.json()["detail"]

    fake_auth_repository.locked = True
    locked = anonymous_client.post(
        "/auth/login", json={"username": "tere", "password": "clave-tere"}
    )
    assert locked.status_code == 429


def test_bearer_session_me_logout_and_revoked_token(
    anonymous_client: TestClient, fake_auth_repository: FakeAuthRepository
) -> None:
    headers = {"Authorization": "Bearer token-tlaquepaque"}
    me = anonymous_client.get("/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["branch_id"] == "tlaquepaque"

    logout = anonymous_client.post("/auth/logout", headers=headers)
    assert logout.status_code == 200
    assert fake_auth_repository.revoked_sessions == [2]

    fake_auth_repository.sessions["token-vencido"] = None  # type: ignore[assignment]
    expired = anonymous_client.get(
        "/auth/me", headers={"Authorization": "Bearer token-vencido"}
    )
    assert expired.status_code == 401
    malformed = anonymous_client.get(
        "/auth/me", headers={"Authorization": "Basic abc"}
    )
    assert malformed.status_code == 401
