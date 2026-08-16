import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// =====================================================================
// MT5 / MT4 REAL BROKER SYNC — MetaApi.cloud
// Actions: create_account | account_info | sync_trades | delete_account
// =====================================================================

const PROVISIONING = "https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai";
const CLIENT_API = "https://mt-client-api-v1.agiliumtrade.agiliumtrade.ai";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const METAAPI_TOKEN = Deno.env.get("METAAPI_TOKEN");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    if (!METAAPI_TOKEN) {
      return json(
        { error: "MetaApi token not configured. Add METAAPI_TOKEN secret." },
        400,
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }
    const supabase = createClient(supabaseUrl, serviceKey);
    const { data: userRes, error: userErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (userErr || !userRes.user) return json({ error: "Unauthorized" }, 401);
    const user = userRes.user;

    const payload = await req.json();
    const action = payload.action as string;
    const metaHeaders = {
      "auth-token": METAAPI_TOKEN,
      "Content-Type": "application/json",
    };

    // ────────────────────────────────────────────────────
    // CREATE ACCOUNT — provision a new MT5/MT4 account
    // ────────────────────────────────────────────────────
    if (action === "create_account") {
      const { broker_name, server, login, password, platform, account_name } =
        payload;
      if (!server || !login || !password) {
        return json({ error: "server, login, and password are required" }, 400);
      }

      const createResp = await fetch(
        `${PROVISIONING}/users/current/accounts`,
        {
          method: "POST",
          headers: metaHeaders,
          body: JSON.stringify({
            name: `${user.id.slice(0, 8)}-${login}`,
            type: "cloud",
            login: String(login),
            password: String(password),
            server: String(server),
            platform: platform === "mt4" ? "mt4" : "mt5",
            magic: 0,
            application: "MetaApi",
            keywords: ["trading-journal"],
          }),
        },
      );

      const createText = await createResp.text();
      if (!createResp.ok) {
        console.error("MetaApi create error:", createResp.status, createText);
        return json(
          {
            error: "Failed to create MetaApi account",
            status: createResp.status,
            details: createText,
          },
          createResp.status,
        );
      }
      const metaAccount = JSON.parse(createText);

      // Deploy so it comes online
      await fetch(
        `${PROVISIONING}/users/current/accounts/${metaAccount.id}/deploy`,
        { method: "POST", headers: metaHeaders },
      ).catch(() => {});

      const { data: brokerAccount, error: baErr } = await supabase
        .from("broker_accounts")
        .insert({
          user_id: user.id,
          account_name: account_name || `${broker_name || server} - ${login}`,
          broker_name: broker_name || server.split("-")[0],
          server_name: server,
          login_id: String(login),
          platform: platform === "mt4" ? "mt4" : "mt5",
          account_type: "live",
          metaapi_account_id: metaAccount.id,
          connection_status: "deploying",
          is_active: true,
        })
        .select()
        .single();
      if (baErr) throw baErr;

      return json({
        brokerAccount,
        metaApiAccountId: metaAccount.id,
        message:
          "Account connected. Deploying MT5 server — this can take 1–2 minutes.",
      });
    }

    // ────────────────────────────────────────────────────
    // ACCOUNT INFO — balance/equity/margin + open positions
    // ────────────────────────────────────────────────────
    if (action === "account_info") {
      const { accountId } = payload;
      const { data: ba } = await supabase
        .from("broker_accounts")
        .select("*")
        .eq("id", accountId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!ba?.metaapi_account_id) return json({ error: "Account not found" }, 404);

      // Provisioning info (deployment state)
      const provResp = await fetch(
        `${PROVISIONING}/users/current/accounts/${ba.metaapi_account_id}`,
        { headers: metaHeaders },
      );
      const provInfo = provResp.ok ? await provResp.json() : null;

      let balance: number | null = null;
      let equity: number | null = null;
      let margin: number | null = null;
      let freeMargin: number | null = null;
      let leverage: number | null = null;
      let positions: any[] = [];
      let status = provInfo?.state || "unknown";
      let lastError: string | null = null;

      if (provInfo?.state === "DEPLOYED" && provInfo?.connectionStatus === "CONNECTED") {
        const infoResp = await fetch(
          `${CLIENT_API}/users/current/accounts/${ba.metaapi_account_id}/account-information`,
          { headers: { "auth-token": METAAPI_TOKEN } },
        );
        if (infoResp.ok) {
          const info = await infoResp.json();
          balance = info.balance ?? null;
          equity = info.equity ?? null;
          margin = info.margin ?? null;
          freeMargin = info.freeMargin ?? null;
          leverage = info.leverage ?? null;
          status = "connected";
        } else {
          lastError = await infoResp.text();
        }

        const posResp = await fetch(
          `${CLIENT_API}/users/current/accounts/${ba.metaapi_account_id}/positions`,
          { headers: { "auth-token": METAAPI_TOKEN } },
        );
        if (posResp.ok) positions = await posResp.json();
      } else {
        status = provInfo?.connectionStatus || provInfo?.state || "deploying";
      }

      const floatingPnl = positions.reduce(
        (s: number, p: any) => s + (Number(p.unrealizedProfit) || 0) + (Number(p.swap) || 0),
        0,
      );
      const marginLevel =
        margin && margin > 0 && equity != null ? (equity / margin) * 100 : null;

      await supabase
        .from("broker_accounts")
        .update({
          balance,
          equity,
          margin,
          free_margin: freeMargin,
          margin_level: marginLevel,
          floating_pnl: floatingPnl,
          leverage,
          connection_status: status,
          last_error: lastError,
          open_positions_count: positions.length,
          sync_source: "metaapi",
        })
        .eq("id", accountId);

      // Equity-curve grade snapshot — one row per poll while connected.
      if (status === "connected") {
        await supabase.from("broker_account_snapshots").insert({
          user_id: user.id,
          broker_account_id: accountId,
          balance,
          equity,
          margin,
          free_margin: freeMargin,
          margin_level: marginLevel,
          floating_pnl: floatingPnl,
          open_positions_count: positions.length,
          currency: ba.currency ?? null,
          leverage,
        });
      }

      return json({ balance, equity, margin, freeMargin, leverage, status, positions });
    }

    // ────────────────────────────────────────────────────
    // SYNC TRADES — idempotent import of open positions + history deals
    // Handles: new trades, exits, SL/TP modifications, partial closes
    // ────────────────────────────────────────────────────
    if (action === "sync_trades") {
      const { accountId, startDate } = payload;
      const { data: ba } = await supabase
        .from("broker_accounts")
        .select("*")
        .eq("id", accountId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!ba?.metaapi_account_id) return json({ error: "Account not found" }, 404);

      const clientHeaders = { "auth-token": METAAPI_TOKEN };
      const metaAccId = ba.metaapi_account_id;

      const from = startDate || ba.last_deal_time || "2000-01-01T00:00:00.000Z";
      const to = new Date().toISOString();

      // Sync-health record for this run.
      const { data: job } = await supabase
        .from("broker_sync_jobs")
        .insert({
          user_id: user.id,
          broker_account_id: accountId,
          job_kind: startDate || !ba.last_deal_time ? "historical" : "incremental",
          status: "running",
          range_from: new Date(from).toISOString(),
          range_to: to,
          started_at: new Date().toISOString(),
        })
        .select("id")
        .maybeSingle();

      const failJob = async (message: string) => {
        if (!job) return;
        await supabase
          .from("broker_sync_jobs")
          .update({ status: "failed", error_message: message, finished_at: new Date().toISOString() })
          .eq("id", job.id);
        await supabase.from("broker_sync_logs").insert({
          user_id: user.id,
          broker_account_id: accountId,
          job_id: job.id,
          level: "error",
          message,
        });
      };

      // 1) OPEN POSITIONS — snapshot live trades with current SL/TP
      const openResp = await fetch(
        `${CLIENT_API}/users/current/accounts/${metaAccId}/positions`,
        { headers: clientHeaders },
      );
      const openPositions: any[] = openResp.ok ? await openResp.json() : [];

      // 2) HISTORY DEALS — for closed trades and to detect exits
      const histResp = await fetch(
        `${CLIENT_API}/users/current/accounts/${metaAccId}/history-deals/time/${from}/${to}`,
        { headers: clientHeaders },
      );
      if (!histResp.ok) {
        const errText = await histResp.text();
        console.error("MetaApi history error:", histResp.status, errText);
        await failJob(`History fetch failed (${histResp.status}): ${errText.slice(0, 400)}`);
        return json(
          { error: "History fetch failed", status: histResp.status, details: errText },
          histResp.status,
        );
      }
      const deals: any[] = await histResp.json();

      let created = 0;
      let updated = 0;
      let skipped = 0;

      const upsertRow = async (row: Record<string, unknown>): Promise<string | null> => {
        const { error, data } = await supabase
          .from("trades")
          .upsert(row, {
            onConflict: "user_id,broker_account_id,magic_number",
            ignoreDuplicates: false,
          })
          .select("id, created_at, updated_at")
          .maybeSingle();
        if (error) {
          console.error("upsert error", error, row);
          skipped++;
          return null;
        }
        // Rough heuristic: created_at ~ updated_at → new insert
        if (data && data.created_at === data.updated_at) created++;
        else updated++;
        return data?.id ?? null;
      };

      const upsertExecutions = async (rows: Record<string, unknown>[]) => {
        if (rows.length === 0) return;
        const { error } = await supabase
          .from("executions")
          .upsert(rows, { onConflict: "trade_id,external_id", ignoreDuplicates: false });
        if (error) console.error("executions upsert error", error);
      };


      // A) UPSERT OPEN POSITIONS (live, mutable — captures SL/TP mods every sync)
      for (const p of openPositions) {
        // MetaApi always returns `time` for open positions; skip if truly missing
        // rather than mislabeling entry_date as "today".
        if (!p.time) {
          skipped++;
          continue;
        }
        const openTime = new Date(p.time);
        const side = String(p.type || "").includes("BUY") ? "long" : "short";
        const tradeId = await upsertRow({
          user_id: user.id,
          broker_account_id: accountId,
          instrument: p.symbol || "UNKNOWN",
          position_type: side,
          entry_date: openTime.toISOString().split("T")[0],
          entry_time: openTime.toTimeString().slice(0, 8),
          entry_price: p.openPrice || 0,
          position_size: p.volume || 0,
          stop_loss: p.stopLoss ?? null,
          target: p.takeProfit ?? null,
          magic_number: String(p.id),
          source: "metaapi",
          commission: p.commission || 0,
          swap: p.swap || 0,
          fees: Math.abs(p.commission || 0) + Math.abs(p.swap || 0),
          notes: p.comment || null,
          // Explicitly clear exit fields — trade is still open
          exit_date: null,
          exit_time: null,
          exit_price: null,
          trade_duration_minutes: null,
          reason: `OPEN · unrealized P&L: ${(p.unrealizedProfit ?? 0).toFixed(2)}`,
        });

        if (tradeId) {
          await upsertExecutions([{
            user_id: user.id,
            trade_id: tradeId,
            side: side === "long" ? "BUY" : "SELL",
            qty: p.volume || 0,
            price: p.openPrice || 0,
            fee: Math.abs(p.commission || 0),
            venue: "metaapi",
            external_id: `pos:${p.id}:entry`,
            executed_at: openTime.toISOString(),
          }]);

          // Running P&L journal: capture the fluctuation at every sync tick.
          // Upsert on (trade_id, ts) so replaying a tick is idempotent.
          const nowIso = new Date().toISOString();
          const { error: snapErr } = await supabase
            .from("pnl_snapshots")
            .upsert([{
              user_id: user.id,
              trade_id: tradeId,
              ts: nowIso,
              running_pnl: Number(p.unrealizedProfit ?? 0),
              running_price: Number(p.currentPrice ?? p.openPrice ?? 0),
            }], { onConflict: "trade_id,ts", ignoreDuplicates: true });
          if (snapErr) console.error("pnl_snapshot error", snapErr);
        }

      }

      // B) CLOSED TRADES — group deals by positionId; when there's an OUT deal, mark closed.
      const grouped: Record<string, any[]> = {};
      for (const d of deals) {
        const key = d.positionId || d.id;
        if (!key) continue;
        (grouped[key] ||= []).push(d);
      }


      // Set of currently open position ids so we don't overwrite an open with stale history
      const openIds = new Set(openPositions.map((p) => String(p.id)));

      for (const [posId, group] of Object.entries(grouped)) {
        if (openIds.has(posId)) continue; // handled in section A
        group.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

        const entry = group.find((d) => d.entryType === "DEAL_ENTRY_IN") || group[0];
        const outs = group.filter((d) => d.entryType === "DEAL_ENTRY_OUT");
        if (!entry || outs.length === 0) continue; // still opening or balance op

        const lastOut = outs[outs.length - 1];
        const openTime = new Date(entry.time);
        const closeTime = new Date(lastOut.time);
        const commission = group.reduce((s, d) => s + (d.commission || 0), 0);
        const swap = group.reduce((s, d) => s + (d.swap || 0), 0);
        const profit = group.reduce((s, d) => s + (d.profit || 0), 0);
        // Partial closes: weighted average exit price across OUT deals
        const totalOutVol = outs.reduce((s, d) => s + (d.volume || 0), 0) || 1;
        const avgExitPrice =
          outs.reduce((s, d) => s + (d.price || 0) * (d.volume || 0), 0) / totalOutVol;

        const side = String(entry.type || "").includes("BUY") ? "long" : "short";
        const tradeId = await upsertRow({
          user_id: user.id,
          broker_account_id: accountId,
          instrument: entry.symbol || "UNKNOWN",
          position_type: side,
          entry_date: openTime.toISOString().split("T")[0],
          entry_time: openTime.toTimeString().slice(0, 8),
          entry_price: entry.price || 0,
          position_size: entry.volume || 0,
          exit_date: closeTime.toISOString().split("T")[0],
          exit_time: closeTime.toTimeString().slice(0, 8),
          exit_price: avgExitPrice || lastOut.price || null,
          trade_duration_minutes: Math.round(
            (closeTime.getTime() - openTime.getTime()) / 60000,
          ),
          magic_number: String(posId),
          source: "metaapi",
          commission,
          swap,
          fees: Math.abs(commission) + Math.abs(swap),
          notes: entry.comment || null,
          reason:
            outs.length > 1
              ? `Partial closes (${outs.length}) · Realized P&L: ${profit.toFixed(2)}`
              : `Realized P&L: ${profit.toFixed(2)}`,
        });

        if (tradeId) {
          const entrySide = side === "long" ? "BUY" : "SELL";
          const exitSide = side === "long" ? "SELL" : "BUY";
          const execRows: Record<string, unknown>[] = [{
            user_id: user.id,
            trade_id: tradeId,
            side: entrySide,
            qty: entry.volume || 0,
            price: entry.price || 0,
            fee: Math.abs(entry.commission || 0),
            venue: "metaapi",
            external_id: `deal:${entry.id}`,
            executed_at: openTime.toISOString(),
          }];
          for (const out of outs) {
            execRows.push({
              user_id: user.id,
              trade_id: tradeId,
              side: exitSide,
              qty: out.volume || 0,
              price: out.price || 0,
              fee: Math.abs(out.commission || 0),
              venue: "metaapi",
              external_id: `deal:${out.id}`,
              executed_at: new Date(out.time).toISOString(),
            });
          }
          await upsertExecutions(execRows);
        }

      }

      // Watermark: newest deal time seen, minus a 1h overlap so late-arriving
      // deals on the next incremental run are not missed.
      const newestDeal = deals.reduce<number>((max, d) => {
        const t = new Date(d.time).getTime();
        return isFinite(t) && t > max ? t : max;
      }, 0);
      const watermark =
        newestDeal > 0 ? new Date(newestDeal - 60 * 60 * 1000).toISOString() : null;

      await supabase
        .from("broker_accounts")
        .update({
          last_sync_at: new Date().toISOString(),
          total_trades_imported: Object.keys(grouped).length,
          open_positions_count: openPositions.length,
          sync_source: "metaapi",
          ...(watermark ? { last_deal_time: watermark } : {}),
        })
        .eq("id", accountId);

      if (job) {
        await supabase
          .from("broker_sync_jobs")
          .update({
            status: "success",
            deals_received: deals.length,
            positions_received: openPositions.length,
            trades_created: created,
            trades_updated: updated,
            finished_at: new Date().toISOString(),
          })
          .eq("id", job.id);
      }

      return json({
        message: `Synced · ${created} new · ${updated} updated · ${openPositions.length} open`,
        created,
        updated,
        skipped,
        openPositions: openPositions.length,
        totalDeals: deals.length,
      });
    }

    // ────────────────────────────────────────────────────
    // DELETE ACCOUNT — undeploy + remove from MetaApi
    // ────────────────────────────────────────────────────
    if (action === "delete_account") {
      const { accountId } = payload;
      const { data: ba } = await supabase
        .from("broker_accounts")
        .select("*")
        .eq("id", accountId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (ba?.metaapi_account_id) {
        await fetch(
          `${PROVISIONING}/users/current/accounts/${ba.metaapi_account_id}/undeploy`,
          { method: "POST", headers: metaHeaders },
        ).catch(() => {});
        await fetch(
          `${PROVISIONING}/users/current/accounts/${ba.metaapi_account_id}`,
          { method: "DELETE", headers: metaHeaders },
        ).catch(() => {});
      }
      await supabase
        .from("broker_accounts")
        .delete()
        .eq("id", accountId)
        .eq("user_id", user.id);
      return json({ message: "Account disconnected." });
    }

    return json({ error: `Unknown action: ${action}` }, 400);
  } catch (error) {
    console.error("metaapi-sync error:", error);
    return json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      500,
    );
  }
});
