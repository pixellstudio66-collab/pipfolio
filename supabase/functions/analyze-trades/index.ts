import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// =====================================================================
// MULTI-AGENT AI SWARM — Trade Analysis System
// =====================================================================

interface AgentResult {
  agent: string;
  status: "success" | "error";
  data: any;
  executedAt: string;
}

// AGENT 2: Statistics Engine (computed client-side, summarized here for AI)
function computeStatsForAI(trades: any[]) {
  const closed = trades.filter((t: any) => t.exit_price !== null);
  if (closed.length === 0) return { totalTrades: 0 };

  const wins = closed.filter((t: any) => {
    const dir = t.position_type === "short" ? -1 : 1;
    return (t.exit_price - t.entry_price) * dir > 0;
  });
  const losses = closed.filter((t: any) => {
    const dir = t.position_type === "short" ? -1 : 1;
    return (t.exit_price - t.entry_price) * dir < 0;
  });

  const pnlList = closed.map((t: any) => {
    const dir = t.position_type === "short" ? -1 : 1;
    const raw = (t.exit_price - t.entry_price) * dir * t.position_size;
    return raw - (t.fees || 0) - (t.swap || 0) - (t.commission || 0);
  });
  const totalPnL = pnlList.reduce((s: number, v: number) => s + v, 0);
  const grossProfit = pnlList.filter((v: number) => v > 0).reduce((s: number, v: number) => s + v, 0);
  const grossLoss = Math.abs(pnlList.filter((v: number) => v < 0).reduce((s: number, v: number) => s + v, 0));

  // Drawdown
  let peak = 0, maxDD = 0, equity = 0;
  const sorted = [...closed].sort((a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime());
  for (const t of sorted) {
    const dir = t.position_type === "short" ? -1 : 1;
    equity += (t.exit_price - t.entry_price) * dir * t.position_size - (t.fees || 0);
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDD) maxDD = dd;
  }

  // Streaks
  let maxConsW = 0, maxConsL = 0, curW = 0, curL = 0;
  for (const p of pnlList) {
    if (p > 0) { curW++; curL = 0; } else { curL++; curW = 0; }
    maxConsW = Math.max(maxConsW, curW);
    maxConsL = Math.max(maxConsL, curL);
  }

  // Session breakdown
  const sessions: Record<string, { count: number; wins: number; pnl: number }> = {};
  for (let i = 0; i < closed.length; i++) {
    const s = closed[i].session_tag || "unknown";
    if (!sessions[s]) sessions[s] = { count: 0, wins: 0, pnl: 0 };
    sessions[s].count++;
    if (pnlList[i] > 0) sessions[s].wins++;
    sessions[s].pnl += pnlList[i];
  }

  // Symbol breakdown
  const symbols: Record<string, { count: number; wins: number; pnl: number }> = {};
  for (let i = 0; i < closed.length; i++) {
    const sym = closed[i].instrument;
    if (!symbols[sym]) symbols[sym] = { count: 0, wins: 0, pnl: 0 };
    symbols[sym].count++;
    if (pnlList[i] > 0) symbols[sym].wins++;
    symbols[sym].pnl += pnlList[i];
  }

  // Strategy breakdown
  const strategies: Record<string, { count: number; wins: number; pnl: number }> = {};
  for (let i = 0; i < closed.length; i++) {
    const strat = closed[i].strategy_tag || "untagged";
    if (!strategies[strat]) strategies[strat] = { count: 0, wins: 0, pnl: 0 };
    strategies[strat].count++;
    if (pnlList[i] > 0) strategies[strat].wins++;
    strategies[strat].pnl += pnlList[i];
  }

  // Emotion breakdown
  const emotions: Record<string, { count: number; wins: number }> = {};
  for (let i = 0; i < closed.length; i++) {
    const emo = closed[i].emotion_tag || "untagged";
    if (!emotions[emo]) emotions[emo] = { count: 0, wins: 0 };
    emotions[emo].count++;
    if (pnlList[i] > 0) emotions[emo].wins++;
  }

  const winRate = (wins.length / closed.length) * 100;
  const avgWin = wins.length > 0 ? grossProfit / wins.length : 0;
  const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0;

  return {
    totalTrades: closed.length,
    wins: wins.length,
    losses: losses.length,
    winRate: winRate.toFixed(1),
    totalPnL: totalPnL.toFixed(2),
    grossProfit: grossProfit.toFixed(2),
    grossLoss: grossLoss.toFixed(2),
    profitFactor: grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : "∞",
    expectancy: (totalPnL / closed.length).toFixed(2),
    avgWin: avgWin.toFixed(2),
    avgLoss: avgLoss.toFixed(2),
    maxDrawdown: maxDD.toFixed(2),
    maxConsecutiveWins: maxConsW,
    maxConsecutiveLosses: maxConsL,
    sessions,
    symbols,
    strategies,
    emotions,
  };
}

// AGENT 3: Trade Analysis Agent (multi-sub-analysis)
async function runAgent(
  agentName: string,
  systemPrompt: string,
  userPrompt: string,
  apiKey: string
): Promise<AgentResult> {
  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      return {
        agent: agentName,
        status: "error",
        data: { httpStatus: response.status, error: text },
        executedAt: new Date().toISOString(),
      };
    }

    const aiData = await response.json();
    return {
      agent: agentName,
      status: "success",
      data: aiData.choices[0].message.content,
      executedAt: new Date().toISOString(),
    };
  } catch (error) {
    return {
      agent: agentName,
      status: "error",
      data: { error: error instanceof Error ? error.message : "Unknown" },
      executedAt: new Date().toISOString(),
    };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { analysisType, timeRange } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) throw new Error("Unauthorized");

    // Fetch trades
    let query = supabase.from("trades").select("*").eq("user_id", user.id).order("entry_date", { ascending: false });
    if (timeRange?.start) query = query.gte("entry_date", timeRange.start);
    if (timeRange?.end) query = query.lte("entry_date", timeRange.end);
    const { data: trades, error: tradesError } = await query;
    if (tradesError) throw tradesError;

    if (!trades || trades.length === 0) {
      return new Response(
        JSON.stringify({ error: "No trades found. Add trades first to generate insights." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Run statistics engine
    const stats = computeStatsForAI(trades);
    const statsJSON = JSON.stringify(stats, null, 2);
    const last50 = JSON.stringify(trades.slice(0, 50), null, 2);

    let agentResults: AgentResult[] = [];
    let finalContent = "";

    // ===================== SWARM ROUTING =====================
    if (analysisType === "full_swarm" || analysisType === "weekly_summary") {
      // Run ALL agents in parallel
      const [patternResult, psychResult, strategyResult, coachingResult] = await Promise.all([
        // Agent 3a: Pattern Detection
        runAgent(
          "PatternDetector",
          "You are an expert trading pattern analyst. Return structured, data-driven findings.",
          `Analyze these trading statistics and recent trades for recurring patterns.

STATS: ${statsJSON}

RECENT TRADES (last 50): ${last50}

Identify:
1. Top winning patterns (time, symbol, session, setup)
2. Top losing patterns (what conditions correlate with losses)
3. Best time of day/session for this trader
4. Symbol-specific edges or weaknesses
5. Strategy effectiveness ranking

Format as clear sections with bullet points. Be specific with numbers.`,
          LOVABLE_API_KEY
        ),

        // Agent 3b: Psychological Analysis
        runAgent(
          "PsychologyAnalyzer",
          "You are a trading psychology expert. Analyze behavior patterns for destructive habits.",
          `Analyze this trader's psychological patterns from their trade data.

STATS: ${statsJSON}

RECENT TRADES: ${last50}

Check for:
1. REVENGE TRADING: Losses followed by outsized positions or rapid re-entries
2. OVERTRADING: Too many trades in short windows (check dates/times)
3. FOMO: Entries at poor prices after moves already started
4. TILT: Consecutive losses with degrading trade quality
5. DISCIPLINE: Are stop losses respected? Is position sizing consistent?

Rate each issue: None / Mild / Moderate / Severe
Give specific examples from the data where possible.`,
          LOVABLE_API_KEY
        ),

        // Agent 3c: Strategy Grading
        runAgent(
          "StrategyGrader",
          "You are a quantitative trading strategy analyst. Grade strategies objectively.",
          `Grade each trading strategy used by this trader.

STRATEGY BREAKDOWN: ${JSON.stringify(stats.strategies || {}, null, 2)}
OVERALL STATS: ${statsJSON}

For each strategy, provide:
- Win Rate
- Profit Factor estimate
- Risk-Adjusted Grade (A+ to F)
- Recommendation (Scale Up / Maintain / Reduce / Eliminate)
- Why

Also identify if the trader should specialize in fewer strategies.`,
          LOVABLE_API_KEY
        ),

        // Agent 3d: Weekly Coaching Report
        runAgent(
          "TradingCoach",
          "You are an elite trading coach who has trained prop firm traders. Be specific, data-driven, and motivating.",
          `Write a comprehensive coaching report for this trader.

PERFORMANCE STATS: ${statsJSON}

RECENT TRADES: ${last50}

Structure your report:

## 📊 Performance Summary
Key metrics overview with context

## 💪 Top 3 Strengths
What this trader does well — with data evidence

## ⚠️ Top 3 Areas for Improvement
Critical weaknesses holding them back — with specific examples

## 🎯 This Week's Action Items
3 concrete, measurable tasks to improve
(e.g., "Reduce position size by 50% during Asian session" not "be more disciplined")

## 🧠 Mindset Note
One psychological insight relevant to their current performance

Keep it under 500 words. Use markdown formatting.`,
          LOVABLE_API_KEY
        ),
      ]);

      agentResults = [patternResult, psychResult, strategyResult, coachingResult];

      // Compile swarm output
      const sections = [];
      if (patternResult.status === "success") sections.push(`## 🔍 Pattern Analysis\n\n${patternResult.data}`);
      if (psychResult.status === "success") sections.push(`## 🧠 Psychology Analysis\n\n${psychResult.data}`);
      if (strategyResult.status === "success") sections.push(`## 📈 Strategy Grades\n\n${strategyResult.data}`);
      if (coachingResult.status === "success") sections.push(`## 🏋️ Coaching Report\n\n${coachingResult.data}`);

      finalContent = sections.join("\n\n---\n\n");

    } else if (analysisType === "pattern_detection") {
      const result = await runAgent(
        "PatternDetector",
        "You are a data analyst specializing in trading pattern recognition.",
        `Analyze these trades for patterns:\n\nSTATS: ${statsJSON}\n\nTRADES: ${last50}\n\nIdentify:\n1. Most profitable times/sessions\n2. Best performing instruments\n3. Most successful strategies\n4. Common mistakes\n5. Risk-reward patterns\n\nBe specific and data-driven.`,
        LOVABLE_API_KEY
      );
      agentResults = [result];
      finalContent = result.status === "success" ? result.data : `Error: ${JSON.stringify(result.data)}`;

    } else if (analysisType === "psychology_analysis") {
      const result = await runAgent(
        "PsychologyAnalyzer",
        "You are a trading psychology expert specializing in behavioral analysis.",
        `Deep psychological analysis of this trader:\n\nSTATS: ${statsJSON}\n\nTRADES: ${last50}\n\nAnalyze:\n1. Revenge trading patterns\n2. Overtrading tendencies\n3. FOMO behavior\n4. Emotional discipline (via emotion_tag data)\n5. Consistency of position sizing\n6. Stop loss respect rate\n\nProvide severity ratings and actionable advice.`,
        LOVABLE_API_KEY
      );
      agentResults = [result];
      finalContent = result.status === "success" ? result.data : `Error: ${JSON.stringify(result.data)}`;

    } else if (analysisType === "strategy_grading") {
      const result = await runAgent(
        "StrategyGrader",
        "You are a quantitative strategy analyst.",
        `Grade all strategies:\n\nSTRATEGIES: ${JSON.stringify(stats.strategies || {}, null, 2)}\nOVERALL: ${statsJSON}\n\nGrade A+ to F with recommendations.`,
        LOVABLE_API_KEY
      );
      agentResults = [result];
      finalContent = result.status === "success" ? result.data : `Error: ${JSON.stringify(result.data)}`;

    } else if (analysisType === "performance_analysis") {
      const result = await runAgent(
        "TradingCoach",
        "You are a trading performance analyst.",
        `Deep dive analysis:\n\nSTATS: ${statsJSON}\n\nTRADES: ${last50}\n\nAnalyze:\n1. Consistency metrics\n2. Risk management effectiveness\n3. Strategy execution quality\n4. Emotional discipline\n5. Improvement trajectory\n\nProvide specific metrics and trends.`,
        LOVABLE_API_KEY
      );
      agentResults = [result];
      finalContent = result.status === "success" ? result.data : `Error: ${JSON.stringify(result.data)}`;

    } else {
      // Default: coaching report
      const result = await runAgent(
        "TradingCoach",
        "You are an expert trading coach. Provide concise, actionable insights.",
        `Analyze and provide a summary:\n\nSTATS: ${statsJSON}\n\nProvide:\n1. Overall performance summary\n2. Top 3 strengths\n3. Top 3 improvements\n4. One actionable recommendation\n\nKeep under 300 words.`,
        LOVABLE_API_KEY
      );
      agentResults = [result];
      finalContent = result.status === "success" ? result.data : `Error: ${JSON.stringify(result.data)}`;
    }

    // Check for rate limit / payment errors from any agent
    for (const r of agentResults) {
      if (r.status === "error" && r.data?.httpStatus === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded, please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (r.status === "error" && r.data?.httpStatus === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add funds to your Lovable AI workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Store insight
    const { data: insight, error: insightError } = await supabase
      .from("ai_insights")
      .insert({
        user_id: user.id,
        insight_type: analysisType,
        content: finalContent,
        metadata: { agents: agentResults.map(r => ({ agent: r.agent, status: r.status, executedAt: r.executedAt })), stats },
        start_date: timeRange?.start || null,
        end_date: timeRange?.end || null,
      })
      .select()
      .single();

    if (insightError) throw insightError;

    return new Response(JSON.stringify({ analysis: finalContent, insight, agentResults: agentResults.map(r => ({ agent: r.agent, status: r.status })) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in analyze-trades swarm:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
