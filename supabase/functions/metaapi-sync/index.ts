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

      await supabase
        .from("broker_accounts")
        .update({
          balance,
          equity,
          margin,
          free_margin: freeMargin,
          leverage,
          connection_status: status,
          last_error: lastError,
          open_positions_count: positions.length,
        })
        .eq("id", accountId);

      return json({ balance, equity, margin, freeMargin, leverage, status, positions });
    }

    // ────────────────────────────────────────────────────
    // SYNC TRADES — import history deals into trades table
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

      const from = startDate || "2000-01-01T00:00:00.000Z";
      const to = new Date().toISOString();
      const histResp = await fetch(
        `${CLIENT_API}/users/current/accounts/${ba.metaapi_account_id}/history-deals/time/${from}/${to}`,
        { headers: { "auth-token": METAAPI_TOKEN } },
      );

      if (!histResp.ok) {
        const errText = await histResp.text();
        console.error("MetaApi history error:", histResp.status, errText);
        return json(
          { error: "History fetch failed", status: histResp.status, details: errText },
          histResp.status,
        );
      }
      const deals = await histResp.json();

      // Group deals by positionId
      const grouped: Record<string, any[]> = {};
      for (const d of deals) {
        const key = d.positionId || d.id;
        (grouped[key] ||= []).push(d);
      }

      let imported = 0;
      let skipped = 0;
      for (const [posId, group] of Object.entries(grouped)) {
        const entry = group.find((d) => d.entryType === "DEAL_ENTRY_IN") || group[0];
        const exit = group.find((d) => d.entryType === "DEAL_ENTRY_OUT");
        if (!entry) continue;

        const openTime = new Date(entry.time);
        const closeTime = exit ? new Date(exit.time) : null;
        const commission = (entry.commission || 0) + (exit?.commission || 0);
        const swap = (entry.swap || 0) + (exit?.swap || 0);
        const profit = group.reduce((s, d) => s + (d.profit || 0), 0);

        const magic = String(posId);
        const tradeRow: Record<string, unknown> = {
          user_id: user.id,
          broker_account_id: accountId,
          instrument: entry.symbol || "UNKNOWN",
          position_type: (entry.type || "").includes("BUY") ? "long" : "short",
          entry_date: openTime.toISOString().split("T")[0],
          entry_time: openTime.toTimeString().slice(0, 8),
          entry_price: entry.price || 0,
          position_size: entry.volume || 0,
          magic_number: magic,
          source: "metaapi",
          commission,
          swap,
          fees: Math.abs(commission) + Math.abs(swap),
          notes: entry.comment || null,
        };
        if (exit && closeTime) {
          tradeRow.exit_date = closeTime.toISOString().split("T")[0];
          tradeRow.exit_time = closeTime.toTimeString().slice(0, 8);
          tradeRow.exit_price = exit.price || null;
          tradeRow.trade_duration_minutes = Math.round(
            (closeTime.getTime() - openTime.getTime()) / 60000,
          );
          (tradeRow as any).reason = `PnL: ${profit.toFixed(2)}`;
        }

        // Upsert by (user_id, broker_account_id, magic_number)
        const { error: insertErr } = await supabase
          .from("trades")
          .upsert(tradeRow, {
            onConflict: "user_id,broker_account_id,magic_number",
            ignoreDuplicates: false,
          });
        if (insertErr) {
          console.error("upsert error", insertErr);
          skipped++;
        } else imported++;
      }

      await supabase
        .from("broker_accounts")
        .update({
          last_sync_at: new Date().toISOString(),
          total_trades_imported: imported,
        })
        .eq("id", accountId);

      return json({
        message: `Synced ${imported} trades (${skipped} skipped) from MetaApi.`,
        tradesImported: imported,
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
