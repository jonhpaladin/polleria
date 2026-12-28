"""Aislamiento entre sucursales, admin de solo consulta y precios independientes."""

from datetime import date

from fastapi.testclient import TestClient

from tests.conftest import (
    ADMIN_USER,
    TERE_USER,
    TLAQUEPAQUE_USER,
    FakeCatalogRepository,
    FakeDailyPriceRepository,
    FakeReportRepository,
    FakeSaleRepository,
    act_as,
)
from tests.test_sync import UUID, ticket_payload


def test_branch_user_cannot_request_another_branch(client: TestClient) -> None:
    assert client.get("/catalog", params={"branch_id": "tere"}).status_code == 403
    assert client.get("/admin/catalog", params={"branch_id": "tere"}).status_code == 403
    response = client.get(
        "/sales",
        params={"from": "2026-11-14", "to": "2026-11-14", "branch_id": "tere"},
    )
    assert response.status_code == 403


def test_admin_requires_branch_for_catalog_and_prices(client: TestClient) -> None:
    act_as(client, ADMIN_USER)

    assert client.get("/catalog").status_code == 422
    assert client.get("/admin/catalog").status_code == 422
    assert client.get("/daily-prices/2026-12-28").status_code == 422
    assert client.get("/catalog", params={"branch_id": "no-existe"}).status_code == 404
    assert client.get("/catalog", params={"branch_id": "tere"}).status_code == 200
    assert client.get("/admin/catalog", params={"branch_id": "zapopan"}).status_code == 200


def test_admin_cannot_sell_sync_void_or_pay_reports_for_branch(client: TestClient) -> None:
    act_as(client, ADMIN_USER)

    assert client.post("/sync", json=ticket_payload()).status_code == 403
    assert (
        client.post(
            f"/sales/{UUID}/void", json={"reason": "Cobro incorrecto"}
        ).status_code
        == 403
    )


def test_sales_are_private_and_admin_can_consolidate(
    client: TestClient, fake_sale_repository: FakeSaleRepository
) -> None:
    assert client.post("/sync", json=ticket_payload()).status_code == 201

    act_as(client, TERE_USER)
    other_branch_history = client.get(
        "/sales", params={"from": "2026-11-14", "to": "2026-11-14"}
    )
    assert other_branch_history.status_code == 200
    assert other_branch_history.json()["sales"] == []
    duplicate_elsewhere = client.post("/sync", json=ticket_payload())
    assert duplicate_elsewhere.status_code == 409
    assert len(fake_sale_repository.sales) == 1

    own_payload = ticket_payload()
    own_payload["client_order_uuid"] = "33333333-3333-4333-8333-333333333333"
    assert client.post("/sync", json=own_payload).status_code == 201
    own_sales = client.get(
        "/sales", params={"from": "2026-11-14", "to": "2026-11-14"}
    ).json()["sales"]
    assert [sale["branch_id"] for sale in own_sales] == ["tere"]

    act_as(client, ADMIN_USER)
    all_sales = client.get(
        "/sales", params={"from": "2026-11-14", "to": "2026-11-14"}
    ).json()["sales"]
    assert len(all_sales) == 2
    only_tere = client.get(
        "/sales",
        params={"from": "2026-11-14", "to": "2026-11-14", "branch_id": "tere"},
    ).json()["sales"]
    assert len(only_tere) == 1
    assert only_tere[0]["branch_id"] == "tere"


def test_void_only_affects_own_branch_and_admin_cannot_void(
    client: TestClient, fake_sale_repository: FakeSaleRepository
) -> None:
    client.post("/sync", json=ticket_payload())

    act_as(client, TERE_USER)
    assert (
        client.post(
            f"/sales/{UUID}/void", json={"reason": "Cobro incorrecto"}
        ).status_code
        == 404
    )

    act_as(client, ADMIN_USER)
    assert (
        client.post(
            f"/sales/{UUID}/void", json={"reason": "Cobro incorrecto"}
        ).status_code
        == 403
    )

    act_as(client, TLAQUEPAQUE_USER)
    assert (
        client.post(
            f"/sales/{UUID}/void", json={"reason": "Cobro incorrecto"}
        ).status_code
        == 200
    )
    assert UUID in fake_sale_repository.voids


def test_prices_update_only_selected_branch_and_admin_owns_active_state(
    client: TestClient, fake_repository: FakeCatalogRepository
) -> None:
    act_as(client, TLAQUEPAQUE_USER)
    branch_update_active = client.put(
        "/admin/products/prd-pierna-muslo", json={"active": False}
    )
    assert branch_update_active.status_code == 403

    branch_prices = client.put(
        "/admin/products/prd-pierna-muslo",
        json={"prices": [{"tier": "lista", "price": "155.00", "is_default": True}]},
    )
    assert branch_prices.status_code == 200

    act_as(client, TERE_USER)
    tere_product = next(
        product
        for product in client.get("/catalog").json()["products"]
        if product["id"] == "prd-pierna-muslo"
    )
    assert tere_product["prices"][0]["price"] == "150.00"

    act_as(client, ADMIN_USER)
    admin_prices = client.put(
        "/admin/products/prd-pierna-muslo",
        params={"branch_id": "zapopan"},
        json={"prices": [{"tier": "lista", "price": "170.00", "is_default": True}]},
    )
    assert admin_prices.status_code == 200
    assert fake_repository.catalogs["zapopan"].products[0].prices[0].price == 170

    deactivated = client.put(
        "/admin/products/prd-pierna-muslo",
        params={"branch_id": "zapopan"},
        json={"active": False},
    )
    assert deactivated.status_code == 200
    act_as(client, TLAQUEPAQUE_USER)
    assert all(
        product["id"] != "prd-pierna-muslo" for product in client.get("/catalog").json()["products"]
    )


def test_daily_prices_are_isolated_by_branch(
    client: TestClient, fake_daily_price_repository: FakeDailyPriceRepository
) -> None:
    payload = {
        "rows": [
            {
                "product_id": "prd-pierna-muslo",
                "unit": "kg",
                "normal_price": "160.00",
                "promotion_price": None,
                "wholesale_price": None,
                "updated_at_utc": "2026-12-28T15:00:00Z",
            }
        ]
    }
    assert client.put("/daily-prices/2026-12-28", json=payload).status_code == 200

    act_as(client, TERE_USER)
    tere_sheet = client.get("/daily-prices/2026-12-28").json()
    assert tere_sheet["rows"] == []

    act_as(client, ADMIN_USER)
    own = client.get(
        "/daily-prices/2026-12-28", params={"branch_id": "tlaquepaque"}
    ).json()
    assert len(own["rows"]) == 1
    assert ("tlaquepaque", date(2026, 12, 28)) in fake_daily_price_repository.sheets


def test_reports_are_scoped_and_admin_gets_consolidated(
    client: TestClient, fake_report_repository: FakeReportRepository
) -> None:
    client.get("/reports/daily", params={"business_date": "2026-11-14"})
    assert fake_report_repository.requested_branch == "tlaquepaque"

    act_as(client, ADMIN_USER)
    client.get("/reports/daily", params={"business_date": "2026-11-14"})
    assert fake_report_repository.requested_branch is None

    client.get(
        "/reports/daily",
        params={"business_date": "2026-11-14", "branch_id": "tere"},
    )
    assert fake_report_repository.requested_branch == "tere"
