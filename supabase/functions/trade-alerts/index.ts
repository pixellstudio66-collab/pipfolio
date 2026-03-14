import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// =====================================================================
// AGENT 4: ALERT & RULES AGENT
// =====================================================================

interface Alert {
  alert_type: string;
  severity: "info" | "warning" | "critical";
  message: string;
  data?: any;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { rules } = await req.json();
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) throw new Error("Unauthorized");

    // Get today's date
    const today = new Date().toISOString().split("T")[0];

    // Fetch today's trades
    const { data: todayTrades, error: todayErr } = await supabase
      .from("trades")
      .select("*")
      .eq("user_id", user.id)
      .eq("entry_date", today);
    if (todayErr) throw todayErr;

    // Fetch recent trades (last 7 days) for streak analysis
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
    const { data: recentTrades, error: recentErr } = await supabase
      .from("trades")
      .select("*")
      .eq("user_id", user.id)
      .gte("entry_date", weekAgo)
      .order("entry_date", { ascending: false });
    if (recentErr) throw recentErr;

    // Fetch risk settings
    const { data: riskSettings } = await supabase
      .from("risk_settings")
      .select("*")
      .eq("user_id", user.id)
      .single();

    const alerts: Alert[] = [];
    const closedToday = (todayTrades || []).filter((t: any) => t.exit_price !== null);

    // Calculate today's P&L
    let dailyPnL = 0;
    for (const t of closedToday) {
      const dir = t.position_type === "short" ? -1 : 1;
      dailyPnL += (t.exit_price - t.entry_price) * dir * t.position_size - (t.fees || 0) - (t.swap || 0) - (t.commission || 0);
    }

    // ---- RULE CHECKS ----

    // 1. Daily loss limit
    const maxDailyLoss = rules?.max_daily_loss_usd || (riskSettings ? riskSettings.account_balance * riskSettings.daily_loss_limit_percent / 100 : 500);
    if (dailyPnL < 0 && Math.abs(dailyPnL) >= maxDailyLoss) {
      alerts.push({
        alert_type: "daily_loss_limit",
        severity: "critical",
        message: `🚨 Daily loss limit BREACHED! Loss: $${Math.abs(dailyPnL).toFixed(2)} / Limit: $${maxDailyLoss.toFixed(2)}. STOP TRADING for today.`,
        data: { dailyPnL, limit: maxDailyLoss },
      });
    } else if (dailyPnL < 0 && Math.abs(dailyPnL) >= maxDailyLoss * 0.8) {
      alerts.push({
        alert_type: "daily_loss_warning",
        severity: "warning",
        message: `⚠️ Approaching daily loss limit. Loss: $${Math.abs(dailyPnL).toFixed(2)} / Limit: $${maxDailyLoss.toFixed(2)}`,
        data: { dailyPnL, limit: maxDailyLoss },
      });
    }

    // 2. Max trades per day
    const maxTradesPerDay = rules?.max_trades_per_day || 10;
    if ((todayTrades || []).length >= maxTradesPerDay) {
      alerts.push({
        alert_type: "max_trades_exceeded",
        severity: "warning",
        message: `⚠️ Maximum trades per day reached (${(todayTrades || []).length}/${maxTradesPerDay}). Consider stopping for today.`,
        data: { count: (todayTrades || []).length, limit: maxTradesPerDay },
      });
    }

    // 3. Max lot size check
    const maxLotSize = rules?.max_lot_size || 10;
    const oversizedTrades = (todayTrades || []).filter((t: any) => t.position_size > maxLotSize);
    if (oversizedTrades.length > 0) {
      alerts.push({
        alert_type: "lot_size_exceeded",
        severity: "warning",
        message: `⚠️ ${oversizedTrades.length} trade(s) today exceed max lot size of ${maxLotSize}. Largest: ${Math.max(...oversizedTrades.map((t: any) => t.position_size))} lots.`,
        data: { trades: oversizedTrades.map((t: any) => ({ id: t.id, instrument: t.instrument, size: t.position_size })) },
      });
    }

    // 4. Session restriction
    const allowedSessions = rules?.allowed_sessions || [];
    if (allowedSessions.length > 0) {
      const violations = (todayTrades || []).filter((t: any) => t.session_tag && !allowedSessions.includes(t.session_tag));
      if (violations.length > 0) {
        alerts.push({
          alert_type: "session_violation",
          severity: "warning",
          message: `⚠️ ${violations.length} trade(s) opened outside allowed sessions (${allowedSessions.join(", ")}). Violated: ${violations.map((t: any) => t.session_tag).join(", ")}`,
          data: { violations: violations.map((t: any) => ({ id: t.id, session: t.session_tag })) },
        });
      }
    }

    // 5. Blocked symbols
    const blockedSymbols = rules?.blocked_symbols || [];
    if (blockedSymbols.length > 0) {
      const blocked = (todayTrades || []).filter((t: any) => blockedSymbols.some((s: string) => t.instrument.toUpperCase().includes(s.toUpperCase())));
      if (blocked.length > 0) {
        alerts.push({
          alert_type: "blocked_symbol",
          severity: "critical",
          message: `🚨 Trade(s) on blocked symbol(s): ${blocked.map((t: any) => t.instrument).join(", ")}`,
          data: { trades: blocked.map((t: any) => ({ id: t.id, instrument: t.instrument })) },
        });
      }
    }

    // 6. Consecutive losses detection (cooling off)
    const closedRecent = (recentTrades || []).filter((t: any) => t.exit_price !== null);
    let consLosses = 0;
    for (const t of closedRecent) {
      const dir = t.position_type === "short" ? -1 : 1;
      const pnl = (t.exit_price - t.entry_price) * dir * t.position_size;
      if (pnl < 0) consLosses++;
      else break;
    }
    const coolOffThreshold = rules?.consecutive_loss_cooloff || 3;
    if (consLosses >= coolOffThreshold) {
      alerts.push({
        alert_type: "consecutive_losses",
        severity: "critical",
        message: `🧊 ${consLosses} consecutive losses detected. Take a break! Step away, review, and come back fresh.`,
        data: { consecutiveLosses: consLosses, threshold: coolOffThreshold },
      });
    }

    // 7. Minimum R:R check
    const minRR = rules?.mandatory_rr_ratio || 0;
    if (minRR > 0) {
      const poorRR = (todayTrades || []).filter((t: any) => {
        if (!t.stop_loss || !t.target || !t.entry_price) return false;
        const risk = Math.abs(t.entry_price - t.stop_loss);
        const reward = Math.abs(t.target - t.entry_price);
        return risk > 0 && reward / risk < minRR;
      });
      if (poorRR.length > 0) {
        alerts.push({
          alert_type: "poor_risk_reward",
          severity: "warning",
          message: `⚠️ ${poorRR.length} trade(s) below minimum R:R of ${minRR}:1`,
          data: { trades: poorRR.map((t: any) => ({ id: t.id, instrument: t.instrument })) },
        });
      }
    }

    // Summary
    const summary = {
      dailyPnL: dailyPnL.toFixed(2),
      tradesToday: (todayTrades || []).length,
      closedToday: closedToday.length,
      consecutiveLosses: consLosses,
      alertCount: alerts.length,
      criticalCount: alerts.filter(a => a.severity === "critical").length,
    };

    return new Response(JSON.stringify({ alerts, summary }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in trade-alerts:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
