"""
Pipfolio MT5 Connector — self-hosted, READ-ONLY bridge.

Runs on a Windows machine with the MetaTrader 5 terminal installed.
It logs in with an INVESTOR (read-only) password, pulls account state,
deals, orders and positions, and pushes them to Pipfolio.

It never sends orders. Only read APIs of the MetaTrader5 package are used.

    pip install -r requirements.txt
    copy .env.example .env   (fill it in)
    python connector.py
"""

from __future__ import annotations

import os
import sys
import time
import uuid
import json
import logging
from datetime import datetime, timedelta, timezone

import requests
from dotenv import load_dotenv

try:
    import MetaTrader5 as mt5
except ImportError:  # pragma: no cover
    print("MetaTrader5 package required: pip install MetaTrader5 (Windows only)")
    raise

load_dotenv()

API_URL = os.environ["PIPFOLIO_API_URL"].rstrip("/")          # .../functions/v1/mt5-connector
ANON_KEY = os.environ["PIPFOLIO_ANON_KEY"]
TOKEN = os.environ["PIPFOLIO_CONNECTOR_TOKEN"]

MT5_LOGIN = int(os.environ["MT5_LOGIN"])
MT5_PASSWORD = os.environ["MT5_PASSWORD"]                     # investor password
MT5_SERVER = os.environ["MT5_SERVER"]
MT5_PATH = os.environ.get("MT5_TERMINAL_PATH") or None

POLL_SECONDS = int(os.environ.get("POLL_SECONDS", "30"))
HISTORY_DAYS = int(os.environ.get("INITIAL_HISTORY_DAYS", "1825"))  # 5 years
OVERLAP_MINUTES = int(os.environ.get("OVERLAP_MINUTES", "120"))
BATCH_SIZE = int(os.environ.get("BATCH_SIZE", "800"))
VERSION = "1.0.0"

MACHINE_ID = os.environ.get("MACHINE_ID") or str(uuid.getnode())

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-7s %(message)s",
    handlers=[logging.StreamHandler(sys.stdout), logging.FileHandler("connector.log")],
)
log = logging.getLogger("pipfolio")

HEADERS = {
    "Content-Type": "application/json",
    "apikey": ANON_KEY,
    "Authorization": f"Bearer {ANON_KEY}",
    "x-connector-token": TOKEN,
}


# ---------------------------------------------------------------- helpers
def iso(ts) -> str:
    if isinstance(ts, (int, float)):
        return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()
    if isinstance(ts, datetime):
        return ts.astimezone(timezone.utc).isoformat()
    return str(ts)


def post(payload: dict) -> dict:
    for attempt in range(4):
        try:
            r = requests.post(API_URL, headers=HEADERS, data=json.dumps(payload), timeout=90)
            if r.status_code < 300:
                return r.json()
            log.warning("API %s: %s", r.status_code, r.text[:400])
            if r.status_code in (401, 403):
                raise SystemExit("Connector token rejected — re-register in Pipfolio.")
        except requests.RequestException as exc:
            log.warning("network error: %s", exc)
        time.sleep(2 ** attempt)
    return {}


# ---------------------------------------------------------------- MT5 reads
def mt5_connect() -> bool:
    kwargs = {"login": MT5_LOGIN, "password": MT5_PASSWORD, "server": MT5_SERVER}
    if MT5_PATH:
        kwargs["path"] = MT5_PATH
    if not mt5.initialize(**kwargs):
        log.error("MT5 initialize failed: %s", mt5.last_error())
        return False
    log.info("MT5 connected — %s @ %s", MT5_LOGIN, MT5_SERVER)
    return True


def account_payload() -> dict:
    info = mt5.account_info()
    if info is None:
        return {}
    d = info._asdict()
    return {
        "login": d.get("login"),
        "name": d.get("name"),
        "server": d.get("server"),
        "company": d.get("company"),
        "currency": d.get("currency"),
        "leverage": d.get("leverage"),
        "balance": d.get("balance"),
        "equity": d.get("equity"),
        "margin": d.get("margin"),
        "margin_free": d.get("margin_free"),
        "margin_level": d.get("margin_level"),
        "trade_mode": d.get("trade_mode"),
    }


def deals_since(start: datetime) -> list[dict]:
    raw = mt5.history_deals_get(start, datetime.now(timezone.utc) + timedelta(days=1))
    out = []
    for d in raw or []:
        x = d._asdict()
        out.append({
            "ticket": x["ticket"],
            "order_ticket": x.get("order"),
            "position_id": x.get("position_id"),
            "symbol": x.get("symbol") or None,
            "deal_type": x.get("type"),
            "entry_type": x.get("entry"),
            "volume": x.get("volume"),
            "price": x.get("price"),
            "commission": x.get("commission"),
            "swap": x.get("swap"),
            "profit": x.get("profit"),
            "fee": x.get("fee"),
            "magic": x.get("magic"),
            "reason": x.get("reason"),
            "comment": x.get("comment"),
            "deal_time": iso(x["time"]),
        })
    return out


def orders_since(start: datetime) -> list[dict]:
    raw = mt5.history_orders_get(start, datetime.now(timezone.utc) + timedelta(days=1))
    out = []
    for o in raw or []:
        x = o._asdict()
        out.append({
            "ticket": x["ticket"],
            "position_id": x.get("position_id"),
            "symbol": x.get("symbol") or None,
            "order_type": x.get("type"),
            "state": x.get("state"),
            "volume_initial": x.get("volume_initial"),
            "volume_current": x.get("volume_current"),
            "price_open": x.get("price_open"),
            "price_current": x.get("price_current"),
            "stop_loss": x.get("sl"),
            "take_profit": x.get("tp"),
            "magic": x.get("magic"),
            "comment": x.get("comment"),
            "time_setup": iso(x["time_setup"]) if x.get("time_setup") else None,
            "time_done": iso(x["time_done"]) if x.get("time_done") else None,
        })
    return out


def open_positions() -> list[dict]:
    raw = mt5.positions_get()
    out = []
    for p in raw or []:
        x = p._asdict()
        out.append({
            "ticket": x["ticket"],
            "symbol": x.get("symbol"),
            "position_type": x.get("type"),
            "volume": x.get("volume"),
            "price_open": x.get("price_open"),
            "price_current": x.get("price_current"),
            "stop_loss": x.get("sl"),
            "take_profit": x.get("tp"),
            "profit": x.get("profit"),
            "swap": x.get("swap"),
            "commission": x.get("commission", 0),
            "magic": x.get("magic"),
            "comment": x.get("comment"),
            "time_open": iso(x["time"]),
        })
    return out


# ---------------------------------------------------------------- sync loop
def chunked(items: list, size: int):
    for i in range(0, len(items), size):
        yield items[i:i + size]


def run_sync(start: datetime, kind: str) -> str | None:
    deals = deals_since(start)
    orders = orders_since(start)
    positions = open_positions()
    acct = account_payload()

    log.info("%s sync — %d deals, %d orders, %d open", kind, len(deals), len(orders), len(positions))

    resume = None
    if not deals and not orders:
        res = post({
            "action": "ingest",
            "job_kind": kind,
            "range_from": iso(start),
            "range_to": iso(datetime.now(timezone.utc)),
            "account": acct,
            "deals": [],
            "orders": [],
            "positions": positions,
        })
        return res.get("resume_from")

    deal_batches = list(chunked(deals, BATCH_SIZE)) or [[]]
    order_batches = list(chunked(orders, BATCH_SIZE)) or [[]]
    total = max(len(deal_batches), len(order_batches))

    for i in range(total):
        last = i == total - 1
        res = post({
            "action": "ingest",
            "job_kind": kind,
            "range_from": iso(start),
            "range_to": iso(datetime.now(timezone.utc)),
            "account": acct if last else {},
            "deals": deal_batches[i] if i < len(deal_batches) else [],
            "orders": order_batches[i] if i < len(order_batches) else [],
            "positions": positions if last else [],
            # only the final batch carries the full position snapshot
            "positions_complete": last,
        })
        resume = res.get("resume_from") or resume
        log.info("  batch %d/%d → created %s, updated %s",
                 i + 1, total, res.get("trades_created"), res.get("trades_updated"))
    return resume


def main() -> None:
    if not mt5_connect():
        sys.exit(1)

    hb = post({
        "action": "heartbeat",
        "version": VERSION,
        "machine_id": MACHINE_ID,
        "terminal_connected": True,
        "terminal_info": {"server": MT5_SERVER, "login": MT5_LOGIN},
    })
    resume_from = hb.get("resume_from")

    if resume_from:
        start = datetime.fromisoformat(resume_from.replace("Z", "+00:00"))
        kind = "incremental"
    else:
        start = datetime.now(timezone.utc) - timedelta(days=HISTORY_DAYS)
        kind = "historical"
    log.info("initial sync from %s (%s)", start.isoformat(), kind)

    watermark = run_sync(start, kind) or iso(datetime.now(timezone.utc))

    while True:
        try:
            time.sleep(POLL_SECONDS)
            if mt5.account_info() is None:
                log.warning("terminal disconnected — reinitializing")
                mt5.shutdown()
                if not mt5_connect():
                    post({"action": "heartbeat", "terminal_connected": False,
                          "version": VERSION, "machine_id": MACHINE_ID,
                          "error": "MT5 terminal unreachable"})
                    continue

            post({
                "action": "heartbeat",
                "version": VERSION,
                "machine_id": MACHINE_ID,
                "terminal_connected": True,
                "terminal_info": {"server": MT5_SERVER, "login": MT5_LOGIN},
            })

            start = datetime.fromisoformat(str(watermark).replace("Z", "+00:00")) \
                - timedelta(minutes=OVERLAP_MINUTES)
            watermark = run_sync(start, "incremental") or watermark
        except KeyboardInterrupt:
            break
        except Exception as exc:  # keep the service alive
            log.exception("sync cycle failed: %s", exc)
            post({"action": "heartbeat", "terminal_connected": True,
                  "version": VERSION, "machine_id": MACHINE_ID, "error": str(exc)[:300]})

    mt5.shutdown()
    log.info("connector stopped")


if __name__ == "__main__":
    main()
