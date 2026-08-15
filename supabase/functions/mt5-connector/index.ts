import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { reconstructTrades, toTradeRow, type RawDeal } from "../_shared/mt5Reconstruct.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-connector-token",
};

// =====================================================================
// SELF-HOSTED MT5 CONNECTOR API
// User (JWT) actions : register | rotate_token | revoke
// Connector (token)  : heartbeat | ingest
// Read-only by design — the connector never sends trade commands.
// =====================================================================

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function sha256(input: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return "pfc_" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const asNum = (v: unknown): number | null => {
  const n = Number(v);
  return isFinite(n) ? n : null;
};

const isoOrNull = (v: unknown): string | null => {
  if (!v) return null;
  const d = new Date(v as string);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const payload = await req.json().catch(() => ({}));
    const action = String(payload.action || "");
    const connectorToken = req.headers.get("x-connector-token");

    // ============================================================
    // CONNECTOR-AUTHENTICATED ACTIONS
    // ============================================================
    if (action === "heartbeat" || action === "ingest") {
      if (!connectorToken) return json({ error: "Missing connector token" }, 401);
      const hash = await sha256(connectorToken);
      const { data: connector } = await supabase
        .from("broker_connectors")
        .select("*")
        .eq("token_hash", hash)
        .eq("is_active", true)
        .maybeSingle();
      if (!connector) return json({ error: "Invalid connector token" }, 401);

      const userId = connector.user_id as string;

      // ---------- HEARTBEAT ----------
      if (action === "heartbeat") {
        await supabase
          .from("broker_connectors")
          .update({
            status: payload.terminal_connected ? "online" : "degraded",
            last_heartbeat_at: new Date().toISOString(),
            connector_version: payload.version ?? connector.connector_version,
            machine_id: payload.machine_id ?? connector.machine_id,
            terminal_info: payload.terminal_info ?? connector.terminal_info,
            last_error: payload.error ?? null,
          })
          .eq("id", connector.id);

        return json({
          ok: true,
          connector_id: connector.id,
          broker_account_id: connector.broker_account_id,
          // Connector uses this to resume incremental sync.
          resume_from: connector.broker_account_id
            ? (
                await supabase
                  .from("broker_accounts")
                  .select("last_deal_time")
                  .eq("id", connector.broker_account_id)
                  .maybeSingle()
              ).data?.last_deal_time ?? null
            : null,
        });
      }

      // ---------- INGEST ----------
      const acct = payload.account ?? {};
      const deals: RawDeal[] = Array.isArray(payload.deals) ? payload.deals : [];
      const orders: any[] = Array.isArray(payload.orders) ? payload.orders : [];
      const positions: any[] = Array.isArray(payload.positions) ? payload.positions : [];

      // Resolve (or create) the broker account this connector feeds.
      let brokerAccountId: string | null = connector.broker_account_id;
      if (!brokerAccountId) {
        const login = String(acct.login ?? "");
        const server = String(acct.server ?? "");
        const { data: existing } = await supabase
          .from("broker_accounts")
          .select("id")
          .eq("user_id", userId)
          .eq("login_id", login)
          .eq("server_name", server)
          .maybeSingle();

        if (existing) brokerAccountId = existing.id;
        else {
          const { data: created, error: createErr } = await supabase
            .from("broker_accounts")
            .insert({
              user_id: userId,
              account_name: acct.name || `${acct.company || server} - ${login}`,
              broker_name: acct.company || server.split("-")[0] || null,
              server_name: server || null,
              login_id: login || null,
              platform: "mt5",
              account_type: acct.trade_mode === 0 ? "demo" : "live",
              currency: acct.currency || "USD",
              sync_source: "connector",
              connection_status: "connected",
              is_active: true,
            })
            .select("id")
            .single();
          if (createErr) throw createErr;
          brokerAccountId = created.id;
        }
        await supabase
          .from("broker_connectors")
          .update({ broker_account_id: brokerAccountId })
          .eq("id", connector.id);
        await supabase
          .from("broker_accounts")
          .update({ connector_id: connector.id })
          .eq("id", brokerAccountId);
      }

      // Open a sync job record.
      const { data: job } = await supabase
        .from("broker_sync_jobs")
        .insert({
          user_id: userId,
          broker_account_id: brokerAccountId,
          connector_id: connector.id,
          job_kind: payload.job_kind === "historical" ? "historical" : "incremental",
          status: "running",
          range_from: isoOrNull(payload.range_from),
          range_to: isoOrNull(payload.range_to),
          started_at: new Date().toISOString(),
          deals_received: deals.length,
          orders_received: orders.length,
          positions_received: positions.length,
        })
        .select("id")
        .single();

      const log = (level: string, message: string, context: unknown = {}) =>
        supabase.from("broker_sync_logs").insert({
          user_id: userId,
          broker_account_id: brokerAccountId,
          job_id: job?.id ?? null,
          level,
          message,
          context: context as Record<string, unknown>,
        });

      try {
        // 1) RAW DEALS ------------------------------------------------
        if (deals.length) {
          const rows = deals
            .filter((d) => d.ticket != null && d.deal_time)
            .map((d) => ({
              user_id: userId,
              broker_account_id: brokerAccountId,
              ticket: Number(d.ticket),
              order_ticket: d.order_ticket != null ? Number(d.order_ticket) : null,
              position_id: d.position_id != null ? Number(d.position_id) : null,
              symbol: d.symbol ?? null,
              deal_type: d.deal_type ?? null,
              entry_type: d.entry_type ?? null,
              volume: asNum(d.volume),
              price: asNum(d.price),
              commission: asNum(d.commission) ?? 0,
              swap: asNum(d.swap) ?? 0,
              profit: asNum(d.profit) ?? 0,
              fee: asNum(d.fee) ?? 0,
              magic: d.magic != null ? Number(d.magic) : null,
              reason: d.reason ?? null,
              comment: d.comment ?? null,
              deal_time: new Date(d.deal_time).toISOString(),
              raw: d as unknown as Record<string, unknown>,
            }));
          for (let i = 0; i < rows.length; i += 500) {
            const { error } = await supabase
              .from("mt5_deals")
              .upsert(rows.slice(i, i + 500), { onConflict: "broker_account_id,ticket" });
            if (error) await log("error", "Deal upsert failed", { error: error.message });
          }
        }

        // 2) RAW ORDERS -----------------------------------------------
        if (orders.length) {
          const rows = orders
            .filter((o) => o.ticket != null)
            .map((o) => ({
              user_id: userId,
              broker_account_id: brokerAccountId,
              ticket: Number(o.ticket),
              position_id: o.position_id != null ? Number(o.position_id) : null,
              symbol: o.symbol ?? null,
              order_type: o.order_type ?? null,
              state: o.state ?? null,
              volume_initial: asNum(o.volume_initial),
              volume_current: asNum(o.volume_current),
              price_open: asNum(o.price_open),
              price_current: asNum(o.price_current),
              stop_loss: asNum(o.stop_loss),
              take_profit: asNum(o.take_profit),
              magic: o.magic != null ? Number(o.magic) : null,
              comment: o.comment ?? null,
              time_setup: isoOrNull(o.time_setup),
              time_done: isoOrNull(o.time_done),
              raw: o,
            }));
          for (let i = 0; i < rows.length; i += 500) {
            const { error } = await supabase
              .from("mt5_orders")
              .upsert(rows.slice(i, i + 500), { onConflict: "broker_account_id,ticket" });
            if (error) await log("error", "Order upsert failed", { error: error.message });
          }
        }

        // 3) LIVE POSITIONS -------------------------------------------
        const openTickets: number[] = [];
        if (positions.length) {
          const rows = positions
            .filter((p) => p.ticket != null)
            .map((p) => {
              openTickets.push(Number(p.ticket));
              return {
                user_id: userId,
                broker_account_id: brokerAccountId,
                ticket: Number(p.ticket),
                symbol: p.symbol ?? null,
                position_type: p.position_type ?? null,
                volume: asNum(p.volume),
                price_open: asNum(p.price_open),
                price_current: asNum(p.price_current),
                stop_loss: asNum(p.stop_loss),
                take_profit: asNum(p.take_profit),
                profit: asNum(p.profit),
                swap: asNum(p.swap),
                commission: asNum(p.commission),
                magic: p.magic != null ? Number(p.magic) : null,
                comment: p.comment ?? null,
                time_open: isoOrNull(p.time_open),
                is_open: true,
                raw: p,
                updated_at: new Date().toISOString(),
              };
            });
          const { error } = await supabase
            .from("mt5_positions")
            .upsert(rows, { onConflict: "broker_account_id,ticket" });
          if (error) await log("error", "Position upsert failed", { error: error.message });
        }
        // Anything previously open but absent from this snapshot is closed.
        if (payload.positions_complete !== false) {
          let q = supabase
            .from("mt5_positions")
            .update({ is_open: false, updated_at: new Date().toISOString() })
            .eq("broker_account_id", brokerAccountId)
            .eq("is_open", true);
          if (openTickets.length) q = q.not("ticket", "in", `(${openTickets.join(",")})`);
          await q;
        }

        // 4) TRADE RECONSTRUCTION -------------------------------------
        // Rebuild from every stored deal touching the positions in this batch,
        // so partial closes across syncs merge into one accurate trade.
        let created = 0;
        let updated = 0;
        const positionIds = [
          ...new Set(
            deals
              .map((d) => (d.position_id != null ? Number(d.position_id) : null))
              .filter((v): v is number => v != null && v !== 0),
          ),
        ];

        if (positionIds.length) {
          for (let i = 0; i < positionIds.length; i += 200) {
            const slice = positionIds.slice(i, i + 200);
            const { data: storedDeals } = await supabase
              .from("mt5_deals")
              .select("*")
              .eq("broker_account_id", brokerAccountId)
              .in("position_id", slice);

            const rebuilt = reconstructTrades((storedDeals || []) as unknown as RawDeal[]);
            for (const t of rebuilt) {
              const row = toTradeRow(t, userId, brokerAccountId!, {
                reason: t.is_closed ? null : undefined,
              });
              const { data, error } = await supabase
                .from("trades")
                .upsert(row, {
                  onConflict: "user_id,broker_account_id,magic_number",
                  ignoreDuplicates: false,
                })
                .select("id, created_at, updated_at")
                .maybeSingle();
              if (error) {
                await log("error", "Trade upsert failed", {
                  error: error.message,
                  position_id: t.position_id,
                });
                continue;
              }
              if (data && data.created_at === data.updated_at) created++;
              else updated++;
            }
          }
        }

        // 5) ACCOUNT STATE + SNAPSHOT ---------------------------------
        const floating = positions.reduce(
          (s: number, p: any) => s + (asNum(p.profit) ?? 0) + (asNum(p.swap) ?? 0),
          0,
        );
        if (Object.keys(acct).length) {
          await supabase.from("broker_account_snapshots").insert({
            user_id: userId,
            broker_account_id: brokerAccountId,
            balance: asNum(acct.balance),
            equity: asNum(acct.equity),
            margin: asNum(acct.margin),
            free_margin: asNum(acct.margin_free),
            margin_level: asNum(acct.margin_level),
            floating_pnl: floating,
            open_positions_count: positions.length,
            currency: acct.currency ?? null,
            leverage: asNum(acct.leverage),
          });
        }

        const latestDeal = deals.reduce<string | null>((max, d) => {
          const t = new Date(d.deal_time).toISOString();
          return !max || t > max ? t : max;
        }, null);

        const { count: importedCount } = await supabase
          .from("trades")
          .select("id", { count: "exact", head: true })
          .eq("broker_account_id", brokerAccountId);

        await supabase
          .from("broker_accounts")
          .update({
            balance: asNum(acct.balance),
            equity: asNum(acct.equity),
            margin: asNum(acct.margin),
            free_margin: asNum(acct.margin_free),
            margin_level: asNum(acct.margin_level),
            floating_pnl: floating,
            leverage: asNum(acct.leverage),
            open_positions_count: positions.length,
            connection_status: "connected",
            last_error: null,
            last_sync_at: new Date().toISOString(),
            total_trades_imported: importedCount ?? 0,
            sync_source: "connector",
            connector_id: connector.id,
            ...(latestDeal ? { last_deal_time: latestDeal } : {}),
          })
          .eq("id", brokerAccountId);

        await supabase
          .from("broker_connectors")
          .update({
            status: "online",
            last_heartbeat_at: new Date().toISOString(),
            last_error: null,
          })
          .eq("id", connector.id);

        if (job) {
          await supabase
            .from("broker_sync_jobs")
            .update({
              status: "success",
              trades_created: created,
              trades_updated: updated,
              finished_at: new Date().toISOString(),
            })
            .eq("id", job.id);
        }

        return json({
          ok: true,
          broker_account_id: brokerAccountId,
          deals_received: deals.length,
          trades_created: created,
          trades_updated: updated,
          resume_from: latestDeal,
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (job) {
          await supabase
            .from("broker_sync_jobs")
            .update({
              status: "failed",
              error_message: msg,
              finished_at: new Date().toISOString(),
            })
            .eq("id", job.id);
        }
        await log("error", "Ingest failed", { error: msg });
        await supabase
          .from("broker_connectors")
          .update({ status: "error", last_error: msg })
          .eq("id", connector.id);
        return json({ error: msg }, 500);
      }
    }

    // ============================================================
    // USER-AUTHENTICATED ACTIONS (JWT)
    // ============================================================
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);
    const { data: userRes, error: userErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (userErr || !userRes.user) return json({ error: "Unauthorized" }, 401);
    const user = userRes.user;

    if (action === "register") {
      const token = newToken();
      const { data, error } = await supabase
        .from("broker_connectors")
        .insert({
          user_id: user.id,
          name: String(payload.name || "MT5 Connector").slice(0, 80),
          broker_account_id: payload.broker_account_id ?? null,
          token_hash: await sha256(token),
          token_prefix: token.slice(0, 12),
          status: "pending",
        })
        .select()
        .single();
      if (error) throw error;
      // Plaintext token is returned exactly once.
      return json({ connector: data, token });
    }

    if (action === "rotate_token") {
      const token = newToken();
      const { data, error } = await supabase
        .from("broker_connectors")
        .update({
          token_hash: await sha256(token),
          token_prefix: token.slice(0, 12),
          status: "pending",
        })
        .eq("id", payload.connector_id)
        .eq("user_id", user.id)
        .select()
        .single();
      if (error) throw error;
      return json({ connector: data, token });
    }

    if (action === "revoke") {
      const { error } = await supabase
        .from("broker_connectors")
        .update({ is_active: false, status: "revoked" })
        .eq("id", payload.connector_id)
        .eq("user_id", user.id);
      if (error) throw error;
      return json({ ok: true });
    }

    return json({ error: `Unknown action: ${action}` }, 400);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("mt5-connector error:", msg);
    return json({ error: msg }, 500);
  }
});
