// =====================================================================
// MT5 TRADE RECONSTRUCTION ENGINE
// Rebuilds logical trades from raw MT5 deals (grouped by position_id).
// Shared by the self-hosted connector ingest and the MetaApi sync path.
// =====================================================================

export interface RawDeal {
  ticket: number | string;
  order_ticket?: number | string | null;
  position_id?: number | string | null;
  symbol?: string | null;
  deal_type?: number | null; // 0 = BUY, 1 = SELL
  entry_type?: number | null; // 0 = IN, 1 = OUT, 2 = INOUT, 3 = OUT_BY
  volume?: number | null;
  price?: number | null;
  commission?: number | null;
  swap?: number | null;
  profit?: number | null;
  fee?: number | null;
  magic?: number | null;
  reason?: number | null;
  comment?: string | null;
  deal_time: string; // ISO
}

export interface ReconstructedTrade {
  position_id: string;
  instrument: string;
  position_type: "long" | "short";
  entry_price: number;
  exit_price: number | null;
  position_size: number;
  entry_at: Date;
  exit_at: Date | null;
  commission: number;
  swap: number;
  profit: number;
  fees: number;
  duration_minutes: number | null;
  is_closed: boolean;
  comment: string | null;
}

const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : Number(v) || 0);

/**
 * Group deals by position and derive volume-weighted entry/exit prices.
 * IN deals (entry_type 0) open or add; OUT / OUT_BY (1, 3) close.
 * INOUT (2) reverses — treated as a close of the prior direction.
 */
export function reconstructTrades(deals: RawDeal[]): ReconstructedTrade[] {
  const byPosition = new Map<string, RawDeal[]>();

  for (const d of deals) {
    const pid = d.position_id != null ? String(d.position_id) : String(d.ticket);
    if (!pid || pid === "0") continue;
    // Balance / credit / commission-only operations carry no symbol — ignore.
    if (!d.symbol) continue;
    const arr = byPosition.get(pid);
    if (arr) arr.push(d);
    else byPosition.set(pid, [d]);
  }

  const out: ReconstructedTrade[] = [];

  for (const [pid, group] of byPosition) {
    group.sort((a, b) => new Date(a.deal_time).getTime() - new Date(b.deal_time).getTime());

    const ins = group.filter((d) => (d.entry_type ?? 0) === 0);
    const outs = group.filter((d) => {
      const e = d.entry_type ?? 0;
      return e === 1 || e === 2 || e === 3;
    });
    if (ins.length === 0) continue;

    const inVol = ins.reduce((s, d) => s + Math.abs(num(d.volume)), 0);
    const outVol = outs.reduce((s, d) => s + Math.abs(num(d.volume)), 0);
    if (inVol <= 0) continue;

    const entryPrice =
      ins.reduce((s, d) => s + num(d.price) * Math.abs(num(d.volume)), 0) / inVol;
    const exitPrice =
      outVol > 0
        ? outs.reduce((s, d) => s + num(d.price) * Math.abs(num(d.volume)), 0) / outVol
        : null;

    const firstIn = ins[0];
    const entryAt = new Date(firstIn.deal_time);
    // Closed only when the full entered volume has been offset.
    const isClosed = outVol > 0 && outVol >= inVol - 1e-8;
    const lastOut = outs.length ? outs[outs.length - 1] : null;
    const exitAt = isClosed && lastOut ? new Date(lastOut.deal_time) : null;

    const commission = group.reduce((s, d) => s + num(d.commission), 0);
    const swap = group.reduce((s, d) => s + num(d.swap), 0);
    const feeOnly = group.reduce((s, d) => s + num(d.fee), 0);
    const profit = group.reduce((s, d) => s + num(d.profit), 0);

    out.push({
      position_id: pid,
      instrument: firstIn.symbol || "UNKNOWN",
      position_type: (firstIn.deal_type ?? 0) === 0 ? "long" : "short",
      entry_price: entryPrice,
      exit_price: exitPrice,
      position_size: inVol,
      entry_at: entryAt,
      exit_at: exitAt,
      commission,
      swap,
      profit,
      fees: Math.abs(commission) + Math.abs(swap) + Math.abs(feeOnly),
      duration_minutes:
        exitAt != null ? Math.round((exitAt.getTime() - entryAt.getTime()) / 60000) : null,
      is_closed: isClosed,
      comment: firstIn.comment || lastOut?.comment || null,
    });
  }

  return out;
}

/** Map a reconstructed trade onto the `trades` table shape. */
export function toTradeRow(
  t: ReconstructedTrade,
  userId: string,
  brokerAccountId: string,
  extra: Record<string, unknown> = {},
) {
  return {
    user_id: userId,
    broker_account_id: brokerAccountId,
    magic_number: t.position_id,
    source: "mt5_connector",
    instrument: t.instrument,
    position_type: t.position_type,
    entry_date: t.entry_at.toISOString().split("T")[0],
    entry_time: t.entry_at.toISOString().slice(11, 19),
    entry_price: t.entry_price,
    position_size: t.position_size,
    exit_date: t.exit_at ? t.exit_at.toISOString().split("T")[0] : null,
    exit_time: t.exit_at ? t.exit_at.toISOString().slice(11, 19) : null,
    exit_price: t.exit_price,
    commission: t.commission,
    swap: t.swap,
    fees: t.fees,
    trade_duration_minutes: t.duration_minutes,
    notes: t.comment,
    ...extra,
  };
}
