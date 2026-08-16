# Pipfolio MT5 Connector (self-hosted)

Read-only bridge between a local **MetaTrader 5 terminal** and your Pipfolio journal.
It authenticates with an **investor password**, so it physically cannot place trades.

```
MT5 Terminal ──▶ MetaTrader5 Python API ──▶ connector.py ──▶ Pipfolio (mt5-connector API)
```

## Requirements

- Windows (or Windows VPS / Wine) with MetaTrader 5 installed and logged in
- Python 3.10+
- Your broker's **investor (read-only) password**

## Setup

1. In Pipfolio, open **Broker Hub → Self-Hosted Connector → Register connector**.
   Copy the token — it is shown once.
2. On the machine running MT5:

```bat
pip install -r requirements.txt
copy .env.example .env
notepad .env          :: paste the token + your MT5 investor login
python connector.py
```

3. Broker Hub flips to **CONNECTED** only after a real handshake and first ingest.

## What it syncs

| Data | Table | Notes |
| --- | --- | --- |
| Account state | `broker_accounts` + `broker_account_snapshots` | balance, equity, margin, margin level, floating P&L |
| History deals | `mt5_deals` | idempotent on `(account, ticket)` |
| History orders | `mt5_orders` | includes SL/TP and order state |
| Open positions | `mt5_positions` | full snapshot each cycle; missing tickets are marked closed |
| Reconstructed trades | `trades` | grouped by `position_id`, volume-weighted entry/exit, partial closes merged |
| Sync health | `broker_sync_jobs`, `broker_sync_logs` | every run recorded with counts and errors |

First run pulls `INITIAL_HISTORY_DAYS` (default 5 years) in batches, then switches to
incremental polling every `POLL_SECONDS` with a `OVERLAP_MINUTES` re-scan window so
late-arriving deals are never missed.

## Run as a service

Use NSSM to keep it alive across reboots:

```bat
nssm install PipfolioConnector "C:\Python311\python.exe" "C:\pipfolio\mt5-connector\connector.py"
nssm set PipfolioConnector AppDirectory C:\pipfolio\mt5-connector
nssm start PipfolioConnector
```

## Security

- Investor password only — never the master password.
- Credentials stay in the local `.env`; they are never uploaded.
- The connector token is stored hashed (SHA-256) in Pipfolio and can be rotated or
  revoked at any time from Broker Hub.
- All traffic is HTTPS.
