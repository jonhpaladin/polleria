"""Respaldo automático de precios del día."""

from datetime import date

from fastapi.testclient import TestClient

from tests.conftest import FakeDailyPriceRepository

DATE = "2026-12-23"


def sheet_payload() -> dict:
    return {
        "rows": [
            {
                "product_id": "prd-pierna",
                "unit": "kg",
                "normal_price": "155.50",
                "promotion_price": "140.00",
                "wholesale_price": None,
                "updated_at_utc": "2026-12-23T15:00:00Z",
            },
            {
                "product_id": "prd-combo",
                "unit": "piece",
                "normal_price": "299.00",
                "promotion_price": None,
                "wholesale_price": "250.00",
                "updated_at_utc": "2026-12-23T15:00:00Z",
            },
        ]
    }


def test_daily_prices_save_and_read_without_key_during_hotfix(
    secured_client: TestClient, fake_daily_price_repository: FakeDailyPriceRepository
) -> None:
    saved = secured_client.put(f"/daily-prices/{DATE}", json=sheet_payload())
    read = secured_client.get(f"/daily-prices/{DATE}")

    assert saved.status_code == 200
    assert read.status_code == 200
    body = read.json()
    assert body["business_date"] == DATE
    assert body["rows"] == [
        {
            "product_id": "prd-combo",
            "unit": "piece",
            "normal_price": "299.00",
            "promotion_price": None,
            "wholesale_price": "250.00",
            "updated_at_utc": "2026-12-23T15:00:00Z",
        },
        {
            "product_id": "prd-pierna",
            "unit": "kg",
            "normal_price": "155.50",
            "promotion_price": "140.00",
            "wholesale_price": None,
            "updated_at_utc": "2026-12-23T15:00:00Z",
        },
    ]
    assert fake_daily_price_repository.sheets[("tlaquepaque", date(2026, 12, 23))].rows


def test_daily_prices_empty_sheet_is_valid_response(client: TestClient) -> None:
    response = client.get(f"/daily-prices/{DATE}")

    assert response.status_code == 200
    assert response.json() == {"business_date": DATE, "rows": []}


def test_daily_prices_replace_the_whole_sheet(
    client: TestClient, fake_daily_price_repository: FakeDailyPriceRepository
) -> None:
    client.put(f"/daily-prices/{DATE}", json=sheet_payload())
    payload = sheet_payload()
    payload["rows"] = [payload["rows"][0]]

    response = client.put(f"/daily-prices/{DATE}", json=payload)

    assert response.status_code == 200
    assert [row["product_id"] for row in response.json()["rows"]] == ["prd-pierna"]


def test_daily_prices_reject_a_price_over_300(client: TestClient) -> None:
    payload = sheet_payload()
    payload["rows"][0]["normal_price"] = "300.01"

    response = client.put(f"/daily-prices/{DATE}", json=payload)

    assert response.status_code == 422


def test_daily_prices_reject_duplicate_products(client: TestClient) -> None:
    payload = sheet_payload()
    payload["rows"][1]["product_id"] = "prd-pierna"

    response = client.put(f"/daily-prices/{DATE}", json=payload)

    assert response.status_code == 422


def test_daily_prices_reject_an_empty_sheet(client: TestClient) -> None:
    response = client.put(f"/daily-prices/{DATE}", json={"rows": []})

    assert response.status_code == 422
