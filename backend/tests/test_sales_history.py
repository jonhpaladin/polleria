"""Historial remoto de ventas sincronizadas."""

from fastapi.testclient import TestClient

from tests.conftest import FakeSaleRepository
from tests.test_sync import UUID, ticket_payload

DEVICE_HEADERS = {"X-Device-Key": "local-secreta"}


def history(
    client: TestClient,
    from_date: str = "2026-11-14",
    to_date: str = "2026-11-14",
):
    return client.get(
        "/sales",
        params={"from": from_date, "to": to_date},
        headers=DEVICE_HEADERS,
    )


def test_sales_history_is_open_without_the_device_key_during_hotfix(
    secured_client: TestClient,
) -> None:
    response = secured_client.get(
        "/sales", params={"from": "2026-11-14", "to": "2026-11-14"}
    )

    assert response.status_code == 200


def test_sales_history_returns_synced_sales_with_decimals(
    secured_client: TestClient, fake_sale_repository: FakeSaleRepository
) -> None:
    created = secured_client.post("/sync", json=ticket_payload(), headers=DEVICE_HEADERS)
    assert created.status_code == 201

    response = history(secured_client)

    assert response.status_code == 200
    body = response.json()
    assert len(body["sales"]) == 1
    sale = body["sales"][0]
    assert sale["client_order_uuid"] == UUID
    assert sale["business_date"] == "2026-11-14"
    assert sale["payment_method"] == "cash"
    assert sale["total"] == "641.75"
    assert sale["status"] == "confirmed"
    assert sale["voided_at_utc"] is None
    assert sale["lines"][0] == {
        "line_id": "linea-pieza",
        "product_id": "prd-pollo-asado",
        "sku": "POLLO-ASADO",
        "name": "Pollo asado",
        "category_name": "Pollo fresco",
        "unit": "piece",
        "quantity": 2,
        "grams": None,
        "price_source": "lista",
        "catalog_unit_price": "220.00",
        "unit_price": "220.00",
        "line_total": "440.00",
    }


def test_sales_history_filters_by_inclusive_business_date(
    secured_client: TestClient, fake_sale_repository: FakeSaleRepository
) -> None:
    secured_client.post("/sync", json=ticket_payload(), headers=DEVICE_HEADERS)

    assert len(history(secured_client, "2026-11-15", "2026-11-16").json()["sales"]) == 0
    assert len(history(secured_client, "2026-11-14", "2026-11-15").json()["sales"]) == 1


def test_sales_history_marks_voided_sales(
    secured_client: TestClient, fake_sale_repository: FakeSaleRepository
) -> None:
    secured_client.post("/sync", json=ticket_payload(), headers=DEVICE_HEADERS)
    secured_client.post(
        f"/sales/{UUID}/void",
        json={"reason": "Cobro incorrecto"},
        headers=DEVICE_HEADERS,
    )

    sale = history(secured_client).json()["sales"][0]

    assert sale["status"] == "voided"
    assert sale["void_reason"] == "Cobro incorrecto"
    assert sale["voided_at_utc"] is not None


def test_sales_history_rejects_an_inverted_range(secured_client: TestClient) -> None:
    response = history(secured_client, "2026-11-15", "2026-11-14")

    assert response.status_code == 422
