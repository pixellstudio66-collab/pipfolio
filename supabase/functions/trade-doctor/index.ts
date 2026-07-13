import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { tradeId } = await req.json();
    if (!tradeId) throw new Error("tradeId is required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, supabaseKey);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);
    if (userError || !user) throw new Error("Unauthorized");

    // Fetch trade + last 20 trades for context
    const { data: trade, error: tradeErr } = await supabase
      .from("trades")
      .select("*")
      .eq("id", tradeId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (tradeErr) throw tradeErr;
    if (!trade) throw new Error("Trade not found");

    const { data: recent } = await supabase
      .from("trades")
      .select("instrument, position_type, entry_price, exit_price, position_size, entry_date, session_tag, strategy_tag, emotion_tag, trade_grade")
      .eq("user_id", user.id)
      .order("entry_date", { ascending: false })
      .limit(20);

    const isClosed = trade.exit_price != null;
    const dir = trade.position_type === "short" ? -1 : 1;
    const grossPnl = isClosed
      ? (Number(trade.exit_price) - Number(trade.entry_price)) * dir * Number(trade.position_size)
      : 0;
    const netPnl = grossPnl - (Number(trade.fees) || 0);
    const isWin = netPnl > 0;

    const systemPrompt = `You are the AI Trade Doctor — an elite trading mentor doing a post-mortem on a single trade.
Return ONLY valid JSON matching this exact TypeScript type, with no code fences and no commentary:
{
  "verdict": string,           // one-sentence verdict, <= 20 words
  "why_won": string | null,    // if the trade won, why. null otherwise
  "why_lost": string | null,   // if the trade lost, why. null otherwise
  "mistake": string | null,    // primary mistake if any, null if none
  "improvement": string,       // one concrete thing to do differently next time
  "score": number,             // execution score 0-100 for this trade
  "tags": string[]             // 1-4 short labels e.g. ["FOMO", "Late Entry"]
}`;

    const userPrompt = `THE TRADE:
${JSON.stringify(trade, null, 2)}

COMPUTED:
- P&L: ${netPnl.toFixed(2)}
- Outcome: ${isClosed ? (isWin ? "WIN" : "LOSS") : "OPEN"}

RECENT CONTEXT (last 20 trades):
${JSON.stringify(recent || [], null, 2)}

Judge the trade against the trader's own recent behavior. Be direct and specific.`;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (aiRes.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again shortly." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (aiRes.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
        status: 402,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!aiRes.ok) {
      const t = await aiRes.text();
      throw new Error(`AI gateway error: ${t}`);
    }

    const aiJson = await aiRes.json();
    const raw = aiJson.choices?.[0]?.message?.content ?? "{}";
    let doctor: any;
    try {
      doctor = JSON.parse(raw);
    } catch {
      // Strip fences if any
      const cleaned = String(raw).replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
      doctor = JSON.parse(cleaned);
    }

    // Upsert as ai_insights row keyed by trade_id in metadata
    // Delete previous doctor rows for this trade so we always keep the latest
    await supabase
      .from("ai_insights")
      .delete()
      .eq("user_id", user.id)
      .eq("insight_type", "trade_doctor")
      .contains("metadata", { trade_id: tradeId });

    const { data: inserted, error: insErr } = await supabase
      .from("ai_insights")
      .insert({
        user_id: user.id,
        insight_type: "trade_doctor",
        content: doctor.verdict || "",
        metadata: { trade_id: tradeId, doctor, pnl: netPnl, isWin, isClosed },
      })
      .select()
      .single();
    if (insErr) throw insErr;

    return new Response(JSON.stringify({ doctor, insight: inserted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("trade-doctor error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
