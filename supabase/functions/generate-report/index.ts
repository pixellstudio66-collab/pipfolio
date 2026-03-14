import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// =====================================================================
// AGENT 5: REPORT GENERATION AGENT
// =====================================================================

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { reportType, dateRange } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) throw new Error("Unauthorized");

    // Determine date range
    const now = new Date();
    let startDate: string, endDate: string;
    
    if (dateRange?.start && dateRange?.end) {
      startDate = dateRange.start;
      endDate = dateRange.end;
    } else if (reportType === "daily") {
      startDate = endDate = now.toISOString().split("T")[0];
    } else if (reportType === "weekly") {
      const weekAgo = new Date(now.getTime() - 7 * 86400000);
      startDate = weekAgo.toISOString().split("T")[0];
      endDate = now.toISOString().split("T")[0];
    } else {
      // monthly
      const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      startDate = monthAgo.toISOString().split("T")[0];
      endDate = now.toISOString().split("T")[0];
    }

    // Fetch trades in range
    const { data: trades, error: trErr } = await supabase
      .from("trades")
      .select("*")
      .eq("user_id", user.id)
      .gte("entry_date", startDate)
      .lte("entry_date", endDate)
      .order("entry_date", { ascending: true });
    if (trErr) throw trErr;

    // Fetch risk settings
    const { data: riskSettings } = await supabase
      .from("risk_settings")
      .select("*")
      .eq("user_id", user.id)
      .single();

    // Compute stats
    const closed = (trades || []).filter((t: any) => t.exit_price !== null);
    const pnlList = closed.map((t: any) => {
      const dir = t.position_type === "short" ? -1 : 1;
      return (t.exit_price - t.entry_price) * dir * t.position_size - (t.fees || 0) - (t.swap || 0) - (t.commission || 0);
    });
    const totalPnL = pnlList.reduce((s: number, v: number) => s + v, 0);
    const wins = pnlList.filter((v: number) => v > 0);
    const losses = pnlList.filter((v: number) => v < 0);
    const winRate = closed.length > 0 ? (wins.length / closed.length * 100) : 0;
    const grossProfit = wins.reduce((s: number, v: number) => s + v, 0);
    const grossLoss = Math.abs(losses.reduce((s: number, v: number) => s + v, 0));

    // Daily breakdown
    const dailyPnL: Record<string, number> = {};
    for (let i = 0; i < closed.length; i++) {
      const d = closed[i].entry_date;
      dailyPnL[d] = (dailyPnL[d] || 0) + pnlList[i];
    }

    // Best/worst trades
    const sortedByPnL = [...closed].map((t, i) => ({ ...t, pnl: pnlList[i] })).sort((a, b) => b.pnl - a.pnl);
    const bestTrades = sortedByPnL.slice(0, 3);
    const worstTrades = sortedByPnL.slice(-3).reverse();

    const reportData = {
      period: { start: startDate, end: endDate, type: reportType },
      summary: {
        totalTrades: closed.length,
        openTrades: (trades || []).length - closed.length,
        winRate: winRate.toFixed(1),
        totalPnL: totalPnL.toFixed(2),
        grossProfit: grossProfit.toFixed(2),
        grossLoss: grossLoss.toFixed(2),
        profitFactor: grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : "∞",
        avgWin: wins.length > 0 ? (grossProfit / wins.length).toFixed(2) : "0",
        avgLoss: losses.length > 0 ? (grossLoss / losses.length).toFixed(2) : "0",
        largestWin: wins.length > 0 ? Math.max(...wins).toFixed(2) : "0",
        largestLoss: losses.length > 0 ? Math.min(...losses.map(l => -Math.abs(l))).toFixed(2) : "0",
      },
      dailyBreakdown: dailyPnL,
      bestTrades: bestTrades.map(t => ({ instrument: t.instrument, pnl: t.pnl.toFixed(2), date: t.entry_date, strategy: t.strategy_tag })),
      worstTrades: worstTrades.map(t => ({ instrument: t.instrument, pnl: t.pnl.toFixed(2), date: t.entry_date, strategy: t.strategy_tag })),
      accountBalance: riskSettings?.account_balance || null,
    };

    // Generate AI coaching summary
    let coachingSummary = "";
    const aiPrompt = reportType === "daily"
      ? `Write a brief daily trading review (3-4 sentences) for ${startDate}. Trades: ${closed.length}, Win rate: ${winRate.toFixed(1)}%, P&L: $${totalPnL.toFixed(2)}. Best trade: ${bestTrades[0]?.instrument || "N/A"}. Key takeaway and one tip for tomorrow.`
      : reportType === "weekly"
      ? `Write a weekly trading review (2 paragraphs). Period: ${startDate} to ${endDate}. Stats: ${closed.length} trades, ${winRate.toFixed(1)}% win rate, $${totalPnL.toFixed(2)} P&L, PF: ${reportData.summary.profitFactor}. Include: performance assessment, key patterns, and 2 improvement areas.`
      : `Write a monthly performance review (3 paragraphs). Period: ${startDate} to ${endDate}. Stats: ${closed.length} trades, ${winRate.toFixed(1)}% win rate, $${totalPnL.toFixed(2)} P&L. Include: overall assessment, trend analysis, strategy recommendations, and goals for next month.`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are an elite trading coach. Be specific, data-driven, motivating." },
          { role: "user", content: aiPrompt },
        ],
      }),
    });

    if (aiResp.ok) {
      const aiData = await aiResp.json();
      coachingSummary = aiData.choices[0].message.content;
    }

    return new Response(JSON.stringify({ report: reportData, coaching: coachingSummary }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in generate-report:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
