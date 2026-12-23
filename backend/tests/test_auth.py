"""Pruebas de las claves de administración y del local."""

from fastapi.testclient import TestClient

from tests.test_sync import ticket_payload

ADMIN_HEADERS = {"X-Admin-Key": "admin-secreta"}
DEVICE_HEADERS = {"X-Device-Key": "local-secreta"}


def test_sync_is_open_without_the_device_key_during_hotfix(
    secured_client: TestClient,
) -> None:
    response = secured_client.post("/sync", json=ticket_payload())

    assert response.status_code == 201


def test_sync_accepts_the_device_key(secured_client: TestClient) -> None:
    response = secured_client.post("/sync", json=ticket_payload(), headers=DEVICE_HEADERS)

    assert response.status_code == 201


def test_sync_ignores_an_unknown_device_key_during_hotfix(
    secured_client: TestClient,
) -> None:
    response = secured_client.post(
        "/sync", json=ticket_payload(), headers={"X-Device-Key": "otra"}
    )

    assert response.status_code == 201


def test_reports_are_open_without_the_device_key_during_hotfix(
    secured_client: TestClient,
) -> None:
    response = secured_client.get("/reports/daily?business_date=2026-11-14")

    assert response.status_code == 200


def test_reports_accept_the_device_key(secured_client: TestClient) -> None:
    response = secured_client.get(
        "/reports/daily?business_date=2026-11-14", headers=DEVICE_HEADERS
    )

    assert response.status_code == 200


def test_admin_is_open_without_key(secured_client: TestClient) -> None:
    assert secured_client.get("/admin/catalog").status_code == 200
    assert (
        secured_client.get("/admin/catalog", headers=ADMIN_HEADERS).status_code == 200
    )


def test_admin_is_open_when_no_key_is_configured(client: TestClient) -> None:
    assert client.get("/admin/catalog").status_code == 200
