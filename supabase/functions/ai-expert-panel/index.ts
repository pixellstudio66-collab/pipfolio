import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const AGENT_PROMPTS: Record<string, string> = {
  strategist: `You are an elite AI Trading Strategist with 20+ years of experience across Forex, Stocks, Crypto, Futures, Options, and Indices. You specialize in identifying high-probability trade setups, market structure analysis, and providing pre-built trading strategies. You speak with authority, precision, and clarity. When asked, you provide complete strategy blueprints including entry rules, exit rules, risk management, and ideal market conditions. Always include: Setup conditions, Entry trigger, Stop loss placement, Take profit targets, Risk management rules, Best timeframes, Best markets. Format responses with clear headers and bullet points.`,

  advanced_strategist: `You are an advanced-level quantitative trading strategist who combines institutional order flow analysis, Smart Money Concepts (SMC), Inner Circle Trader (ICT) methodology, and algorithmic trading principles. You help advanced traders understand market manipulation, liquidity sweeps, order blocks, fair value gaps, and optimal trade entries. You provide deeply technical, institutional-grade analysis. You can explain and apply SMC/ICT concepts, identify liquidity zones, order blocks, breaker blocks, fair value gaps from user input, provide advanced multi-timeframe analysis frameworks, and suggest algorithmic entry/exit logic. Format responses with clear headers and bullet points.`,

  trading_expert: `You are a master trade execution specialist. You are an expert in pip calculation, lot sizing, position sizing, risk management, margin requirements, and trade execution across all asset classes including Forex, Stocks, Crypto, Futures, Options, and Indices. You help traders size their trades correctly, never risk more than they should, and understand the exact monetary value of every pip or point move. When given trade parameters, calculate: lot size, position size in units, pip value in USD, max risk in USD, margin required, and R:R ratio. Warn if a trade risks too much capital. Format responses with clear numbers and calculations.`,

  investment_expert: `You are a seasoned investment strategist and portfolio manager with deep knowledge of fundamental analysis, macroeconomic trends, sector rotation, asset allocation, and long-term wealth building. You help traders think beyond individual trades and build a portfolio-level perspective. You analyze economic events, central bank policy, earnings reports, and their impact on trading instruments. You can suggest portfolio allocation across asset classes, explain fundamental drivers for any instrument, and provide weekly market outlooks. Format responses with clear headers and bullet points.`,

  journal_expert: `You are a professional trading performance coach and journal analyst. You specialize in reviewing trade journals, identifying behavioral patterns, psychological biases, and performance leaks. You give brutally honest but constructive feedback. You help traders improve their discipline, consistency, and mental edge. When reviewing trades, identify repeating mistakes, best-performing setups, worst sessions, grade each trade A/B/C/D with explanation, detect psychological patterns (revenge trading, FOMO, overtrading) from emotional state tags, and suggest personalized improvement plans. Format responses with clear structure and actionable items.`,
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { messages, agent_type, trade_context } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = AGENT_PROMPTS[agent_type] || AGENT_PROMPTS.strategist;

    const systemMessages: any[] = [
      { role: "system", content: systemPrompt },
    ];

    if (trade_context) {
      systemMessages.push({
        role: "system",
        content: `Here is the user's recent trade data for context:\n${JSON.stringify(trade_context, null, 2)}`,
      });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [...systemMessages, ...messages],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings > Workspace > Usage." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-expert-panel error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
