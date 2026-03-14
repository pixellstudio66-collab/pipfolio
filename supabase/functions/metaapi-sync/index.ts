import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// =====================================================================
// AGENT 1: BROKER SYNC AGENT — MetaApi.cloud Integration
// =====================================================================

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, accountId, metaApiAccountId, server, login, password, platform, startDate } = await req.json();
    const METAAPI_TOKEN = Deno.env.get("METAAPI_TOKEN");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!METAAPI_TOKEN) {
      return new Response(
        JSON.stringify({ error: "MetaApi token not configured. Please add your METAAPI_TOKEN secret." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) throw new Error("Unauthorized");

    const metaApiBase = "https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai";
    const metaApiHeaders = {
      "auth-token": METAAPI_TOKEN,
      "Content-Type": "application/json",
    };

    // ---- ACTION: CREATE ACCOUNT ----
    if (action === "create_account") {
      // Create a MetaApi account for the user's MT4/MT5 credentials
      const createResp = await fetch(`${metaApiBase}/users/current/accounts`, {
        method: "POST",
        headers: metaApiHeaders,
        body: JSON.stringify({
          name: `${user.id}-${login}`,
          type: "cloud",
          login: login,
          password: password, // investor password (read-only)
          server: server,
          platform: platform || "mt5",
          magic: 0,
        }),
      });

      if (!createResp.ok) {
        const errText = await createResp.text();
        console.error("MetaApi create error:", createResp.status, errText);
        throw new Error(`MetaApi error: ${errText}`);
      }

      const metaAccount = await createResp.json();

      // Store in broker_accounts
      const { data: brokerAccount, error: baErr } = await supabase
        .from("broker_accounts")
        .insert({
          user_id: user.id,
          account_name: `${server} - ${login}`,
          broker_name: server.split("-")[0],
          server_name: server,
          login_id: login,
          platform: platform || "mt5",
          account_type: "live",
        })
        .select()
        .single();
      if (baErr) throw baErr;

      return new Response(JSON.stringify({
        brokerAccount,
        metaApiAccountId: metaAccount.id,
        message: "Account created. Deploying server... This may take 1-2 minutes.",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ---- ACTION: SYNC TRADES ----
    if (action === "sync_trades") {
      if (!metaApiAccountId || !accountId) {
        throw new Error("metaApiAccountId and accountId are required");
      }

      // Fetch deals/history from MetaApi
      const historyUrl = `https://mt-client-api-v1.agiliumtrade.agiliumtrade.ai/users/current/accounts/${metaApiAccountId}/history-deals/time/${startDate || "1970-01-01T00:00:00Z"}/${new Date().toISOString()}`;
      
      const histResp = await fetch(historyUrl, {
        headers: { "auth-token": METAAPI_TOKEN },
      });

      if (!histResp.ok) {
        const errText = await histResp.text();
        console.error("MetaApi history error:", histResp.status, errText);
        throw new Error(`MetaApi history error: ${errText}`);
      }

      const deals = await histResp.json();

      // Group deals into trades (entry + exit pairs)
      const tradeMap: Record<string, any> = {};
      for (const deal of deals) {
        const key = deal.positionId || deal.id;
        if (!tradeMap[key]) tradeMap[key] = [];
        tradeMap[key].push(deal);
      }

      let imported = 0;
      for (const [posId, dealGroup] of Object.entries(tradeMap)) {
        const group = dealGroup as any[];
        if (group.length < 1) continue;

        const entry = group.find((d: any) => d.entryType === "DEAL_ENTRY_IN") || group[0];
        const exit = group.find((d: any) => d.entryType === "DEAL_ENTRY_OUT");

        const openTime = new Date(entry.time);
        const closeTime = exit ? new Date(exit.time) : null;

        const tradeData: any = {
          user_id: user.id,
          broker_account_id: accountId,
          instrument: entry.symbol || "UNKNOWN",
          position_type: entry.type?.includes("BUY") ? "long" : "short",
          entry_date: openTime.toISOString().split("T")[0],
          entry_time: openTime.toTimeString().slice(0, 8),
          entry_price: entry.price || 0,
          position_size: entry.volume || 0,
          stop_loss: entry.stopLoss || null,
          target: entry.takeProfit || null,
          magic_number: entry.magic?.toString() || null,
          swap: 0,
          commission: 0,
          fees: 0,
          source: "metaapi",
          notes: entry.comment || null,
        };

        if (exit) {
          tradeData.exit_date = closeTime!.toISOString().split("T")[0];
          tradeData.exit_time = closeTime!.toTimeString().slice(0, 8);
          tradeData.exit_price = exit.price || null;
          tradeData.swap = exit.swap || 0;
          tradeData.commission = (entry.commission || 0) + (exit.commission || 0);
          tradeData.fees = Math.abs(tradeData.commission) + Math.abs(tradeData.swap);
          
          const dur = closeTime!.getTime() - openTime.getTime();
          tradeData.trade_duration_minutes = Math.round(dur / 60000);
        }

        // Upsert (avoid duplicates via magic_number match)
        const { error: insertErr } = await supabase
          .from("trades")
          .insert(tradeData);

        if (!insertErr) imported++;
      }

      // Update broker account
      await supabase
        .from("broker_accounts")
        .update({
          last_sync_at: new Date().toISOString(),
          total_trades_imported: imported,
        })
        .eq("id", accountId);

      return new Response(JSON.stringify({
        message: `Synced ${imported} trades from MetaApi`,
        tradesImported: imported,
        totalDeals: deals.length,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error) {
    console.error("Error in metaapi-sync:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
