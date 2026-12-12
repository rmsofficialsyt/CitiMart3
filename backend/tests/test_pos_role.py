"""Tests for the read-only, store-scoped Citi Mart POS / Cashier role."""
from __future__ import annotations

from datetime import date, time

import pytest

from config.auth_users import AUTH_USERS, ENV_PASSWORD_SUFFIX, POS_USERNAME_BY_STORE
from src import daily_dashboard_store
from tests.conftest import make_token


def _pos_headers(store: str) -> dict[str, str]:
    username = POS_USERNAME_BY_STORE[store]
    return {"Authorization": f"Bearer {make_token('pos', store, username)}"}


def test_pos_accounts_defined_for_all_three_stores():
    for code in ("NM", "HB", "CHW"):
        username = POS_USERNAME_BY_STORE[code]
        assert AUTH_USERS[username] == ("pos", code)
        assert ENV_PASSWORD_SUFFIX[username] == f"POS_{code}"


@pytest.mark.parametrize("store", ["NM", "HB", "CHW"])
def test_pos_can_read_own_live_dashboard(client, store):
    headers = _pos_headers(store)
    r_live = client.get("/api/daily/live", params={"store": store, "date": "2026-08-20"}, headers=headers)
    assert r_live.status_code == 200

    r_ops = client.get("/api/daily/operations-log", params={"store": store, "date": "2026-08-20"}, headers=headers)
    assert r_ops.status_code == 200

    r_chart = client.get(
        "/api/charts/daily_timeslot_breakdown",
        params={"stores": store, "start": "2026-08-20"},
        headers=headers,
    )
    assert r_chart.status_code == 200


def test_pos_cannot_read_other_store_or_overall(client):
    nm_pos = _pos_headers("NM")
    assert client.get("/api/daily/live", params={"store": "HB", "date": "2026-08-20"}, headers=nm_pos).status_code == 403
    assert client.get("/api/daily/operations-log", params={"store": "CHW", "date": "2026-08-20"}, headers=nm_pos).status_code == 403
    assert client.get("/api/daily/live/overall", params={"date": "2026-08-20"}, headers=nm_pos).status_code == 403


def test_pos_cannot_mutate_any_daily_or_advisor_data(client, db_session):
    nm_pos = _pos_headers("NM")
    row = daily_dashboard_store.add_bill_entry(db_session, "NM", date(2026, 8, 20), time(11, 30), 500.0, 2.0)["row"]

    assert (
        client.post(
            "/api/daily/bill-log",
            json={"store": "NM", "date": "2026-08-20", "bill_time": "12:00", "net_amount": 100, "bill_quantity": 1},
            headers=nm_pos,
        ).status_code
        == 403
    )
    assert (
        client.put(
            "/api/daily/bill-log",
            json={"store": "NM", "row": row, "bill_time": "12:00", "net_amount": 999, "bill_quantity": 5},
            headers=nm_pos,
        ).status_code
        == 403
    )
    assert client.delete("/api/daily/bill-log", params={"store": "NM", "row": row}, headers=nm_pos).status_code == 403
    assert (
        client.post(
            "/api/daily/footfall-log",
            json={"store": "NM", "date": "2026-08-20", "time": "12:00", "footfall": 10},
            headers=nm_pos,
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/daily/nob-log",
            json={"store": "NM", "date": "2026-08-20", "time": "12:00", "nob": 5},
            headers=nm_pos,
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/daily/save-entry",
            json={"store": "NM", "date": "2026-08-20", "reason": "attempt"},
            headers=nm_pos,
        ).status_code
        == 403
    )
    assert (
        client.put(
            "/api/advisor/actions",
            json={"store": "NM", "date": "2026-08-20", "action_key": "task1", "done": True},
            headers=nm_pos,
        ).status_code
        == 403
    )


def test_pos_blocked_from_non_dashboard_modules(client):
    nm_pos = _pos_headers("NM")
    assert client.get("/api/daily/history/dates", params={"store": "NM"}, headers=nm_pos).status_code == 403
    assert client.get("/api/daily/report", params={"store": "NM", "format": "xlsx"}, headers=nm_pos).status_code == 403
    assert client.get("/api/daily/requisitions", headers=nm_pos).status_code == 403
    assert client.get("/api/daily/stocks/summary", headers=nm_pos).status_code == 403
    assert client.get("/api/daily/staff/summary", params={"store_code": "NM"}, headers=nm_pos).status_code == 403
    assert client.get("/api/targets", params={"store": "NM"}, headers=nm_pos).status_code == 403
