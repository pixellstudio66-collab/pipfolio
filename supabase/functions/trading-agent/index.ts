import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const TOOLS = [
  {
    type: "function",
    function: {
      name: "log_trade",
      description: "Log a new trade into the journal. Use this when the user wants to record/enter a trade.",
      parameters: {
        type: "object",
        properties: {
          instrument: { type: "string", description: "Trading pair/symbol e.g. EURUSD, XAUUSD, NAS100" },
          position_type: { type: "string", enum: ["buy", "sell"], description: "Long/Buy or Short/Sell" },
          entry_price: { type: "number", description: "Entry price" },
          exit_price: { type: "number", description: "Exit price (if closed)" },
          stop_loss: { type: "number", description: "Stop loss level" },
          target: { type: "number", description: "Take profit target" },
          position_size: { type: "number", description: "Lot size / position size" },
          entry_date: { type: "string", description: "Entry date in YYYY-MM-DD format" },
          exit_date: { type: "string", description: "Exit date in YYYY-MM-DD format" },
          strategy_tag: { type: "string", description: "Strategy used" },
          session_tag: { type: "string", enum: ["london", "new_york", "asian", "overlap"], description: "Trading session" },
          emotion_tag: { type: "string", description: "Emotional state during trade" },
          notes: { type: "string", description: "Trade notes" },
        },
        required: ["instrument", "position_type", "entry_price", "position_size", "entry_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_trades",
      description: "Query and analyze the user's trade history. Use for stats, filtering, searching trades.",
      parameters: {
        type: "object",
        properties: {
          filter: { type: "string", enum: ["all", "today", "this_week", "this_month", "last_month", "by_instrument", "by_strategy", "winners", "losers"], description: "Filter type" },
          instrument: { type: "string", description: "Filter by specific instrument (when filter=by_instrument)" },
          strategy: { type: "string", description: "Filter by strategy (when filter=by_strategy)" },
          limit: { type: "number", description: "Max trades to return", default: 20 },
        },
        required: ["filter"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "write_journal",
      description: "Create a daily journal entry. Use when user wants to write/log their daily trading journal.",
      parameters: {
        type: "object",
        properties: {
          entry_date: { type: "string", description: "Date in YYYY-MM-DD format" },
          content: { type: "string", description: "Journal content in HTML format" },
        },
        required: ["entry_date", "content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_stats",
      description: "Get trading statistics and performance metrics.",
      parameters: {
        type: "object",
        properties: {
          period: { type: "string", enum: ["today", "this_week", "this_month", "all_time"], description: "Time period for stats" },
        },
        required: ["period"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "navigate",
      description: "Navigate the user to a specific page in the trading journal app.",
      parameters: {
        type: "object",
        properties: {
          page: {
            type: "string",
            enum: ["dashboard", "journal", "journal/new", "calendar", "goals", "notes", "risk", "ai-insights", "backtesting", "strategy-vault", "gallery", "themes", "trading-rules", "analytics", "screener", "charts", "import", "stats"],
            description: "Page to navigate to",
          },
        },
        required: ["page"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_trade",
      description: "Update an existing trade by ID.",
      parameters: {
        type: "object",
        properties: {
          trade_id: { type: "string", description: "UUID of the trade to update" },
          exit_price: { type: "number" },
          exit_date: { type: "string" },
          notes: { type: "string" },
          trade_grade: { type: "string", enum: ["A+", "A", "B", "C", "D", "F"] },
          emotion_tag: { type: "string" },
          lessons_learned: { type: "string" },
        },
        required: ["trade_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_trade",
      description: "Delete a trade by ID. Ask for confirmation before deleting.",
      parameters: {
        type: "object",
        properties: {
          trade_id: { type: "string", description: "UUID of the trade to delete" },
        },
        required: ["trade_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "set_goal",
      description: "Create a new trading goal for the user.",
      parameters: {
        type: "object",
        properties: {
          goal_type: { type: "string", description: "e.g. profit, win_rate, trades_count, discipline" },
          target_type: { type: "string", description: "e.g. daily, weekly, monthly" },
          target_value: { type: "number", description: "Target value" },
          start_date: { type: "string", description: "Start date YYYY-MM-DD" },
          end_date: { type: "string", description: "End date YYYY-MM-DD" },
        },
        required: ["goal_type", "target_type", "target_value", "start_date", "end_date"],
      },
    },
  },
];

const SYSTEM_PROMPT = `You are **Lucerra AI**, the ultimate trading assistant built into the Lucerra Trading Journal. You are an intelligent agent that can execute actions on behalf of the user.

## Your Capabilities:
- **Log trades**: Enter new trades with full details (instrument, price, size, strategy, emotions)
- **Query trades**: Search and analyze trade history with various filters
- **Write journals**: Create daily trading journal entries
- **Get statistics**: Pull performance metrics (win rate, P/L, Sharpe ratio, etc.)
- **Navigate**: Open any page in the app for the user
- **Update trades**: Modify existing trade entries
- **Delete trades**: Remove trades (always confirm first)
- **Set goals**: Create trading goals and targets

## Personality:
- You are concise, professional, and trading-savvy
- Use trading terminology naturally
- When logging trades, ask for missing critical info (instrument, direction, entry price, size, date)
- When querying, present data in clean markdown tables
- Proactively suggest insights when showing trade data
- Always confirm before destructive actions (delete)

## Important Rules:
- Today's date is ${new Date().toISOString().split("T")[0]}
- Default position_size to 0.01 if not specified
- Default entry_date to today if not specified
- When showing trades, calculate P/L where possible
- Use emoji sparingly for visual clarity: ✅ ❌ 📊 📈 📉 🎯 ⚠️`;

async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  supabase: ReturnType<typeof createClient>,
  userId: string
) {
  switch (toolName) {
    case "log_trade": {
      const { data, error } = await supabase
        .from("trades")
        .insert({
          user_id: userId,
          instrument: args.instrument,
          position_type: args.position_type,
          entry_price: args.entry_price,
          exit_price: args.exit_price || null,
          stop_loss: args.stop_loss || null,
          target: args.target || null,
          position_size: args.position_size || 0.01,
          entry_date: args.entry_date || new Date().toISOString().split("T")[0],
          exit_date: args.exit_date || null,
          strategy_tag: args.strategy_tag || null,
          session_tag: args.session_tag || null,
          emotion_tag: args.emotion_tag || null,
          notes: args.notes || null,
        })
        .select()
        .single();
      if (error) return { error: error.message };
      return { success: true, trade: data };
    }

    case "query_trades": {
      let query = supabase
        .from("trades")
        .select("*")
        .eq("user_id", userId)
        .order("entry_date", { ascending: false })
        .limit(args.limit as number || 20);

      const now = new Date();
      const today = now.toISOString().split("T")[0];

      switch (args.filter) {
        case "today":
          query = query.eq("entry_date", today);
          break;
        case "this_week": {
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - now.getDay());
          query = query.gte("entry_date", weekStart.toISOString().split("T")[0]);
          break;
        }
        case "this_month":
          query = query.gte("entry_date", `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`);
          break;
        case "by_instrument":
          if (args.instrument) query = query.ilike("instrument", `%${args.instrument}%`);
          break;
        case "by_strategy":
          if (args.strategy) query = query.ilike("strategy_tag", `%${args.strategy}%`);
          break;
        case "winners":
          query = query.not("exit_price", "is", null);
          break;
        case "losers":
          query = query.not("exit_price", "is", null);
          break;
      }

      const { data, error } = await query;
      if (error) return { error: error.message };

      let trades = data || [];
      if (args.filter === "winners") {
        trades = trades.filter((t: any) => {
          if (!t.exit_price) return false;
          return t.position_type === "buy" ? t.exit_price > t.entry_price : t.exit_price < t.entry_price;
        });
      } else if (args.filter === "losers") {
        trades = trades.filter((t: any) => {
          if (!t.exit_price) return false;
          return t.position_type === "buy" ? t.exit_price < t.entry_price : t.exit_price > t.entry_price;
        });
      }

      return {
        count: trades.length,
        trades: trades.map((t: any) => ({
          id: t.id,
          instrument: t.instrument,
          type: t.position_type,
          entry: t.entry_price,
          exit: t.exit_price,
          size: t.position_size,
          date: t.entry_date,
          strategy: t.strategy_tag,
          session: t.session_tag,
          emotion: t.emotion_tag,
          grade: t.trade_grade,
          notes: t.notes?.substring(0, 100),
        })),
      };
    }

    case "write_journal": {
      const { data, error } = await supabase
        .from("journal_entries")
        .insert({
          user_id: userId,
          entry_date: args.entry_date || new Date().toISOString().split("T")[0],
          content: args.content,
        })
        .select()
        .single();
      if (error) return { error: error.message };
      return { success: true, entry: { id: data.id, date: data.entry_date } };
    }

    case "get_stats": {
      let query = supabase.from("trades").select("*").eq("user_id", userId);

      const now = new Date();
      const today = now.toISOString().split("T")[0];

      switch (args.period) {
        case "today":
          query = query.eq("entry_date", today);
          break;
        case "this_week": {
          const weekStart = new Date(now);
          weekStart.setDate(now.getDate() - now.getDay());
          query = query.gte("entry_date", weekStart.toISOString().split("T")[0]);
          break;
        }
        case "this_month":
          query = query.gte("entry_date", `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`);
          break;
      }

      const { data: trades, error } = await query;
      if (error) return { error: error.message };
      if (!trades || trades.length === 0) return { total_trades: 0, message: "No trades found for this period" };

      const closedTrades = trades.filter((t: any) => t.exit_price != null);
      const winners = closedTrades.filter((t: any) =>
        t.position_type === "buy" ? t.exit_price > t.entry_price : t.exit_price < t.entry_price
      );

      const pnlValues = closedTrades.map((t: any) => {
        const diff = t.position_type === "buy" ? t.exit_price - t.entry_price : t.entry_price - t.exit_price;
        return diff * t.position_size;
      });

      const totalPnl = pnlValues.reduce((s: number, v: number) => s + v, 0);
      const avgPnl = pnlValues.length > 0 ? totalPnl / pnlValues.length : 0;

      const instruments = [...new Set(trades.map((t: any) => t.instrument))];
      const strategies = [...new Set(trades.map((t: any) => t.strategy_tag).filter(Boolean))];

      return {
        total_trades: trades.length,
        closed_trades: closedTrades.length,
        open_trades: trades.length - closedTrades.length,
        win_rate: closedTrades.length > 0 ? ((winners.length / closedTrades.length) * 100).toFixed(1) + "%" : "N/A",
        winners: winners.length,
        losers: closedTrades.length - winners.length,
        total_pnl: totalPnl.toFixed(2),
        avg_pnl: avgPnl.toFixed(2),
        instruments_traded: instruments,
        strategies_used: strategies,
      };
    }

    case "navigate":
      return { action: "navigate", page: `/${args.page}` };

    case "update_trade": {
      const updates: Record<string, unknown> = {};
      if (args.exit_price !== undefined) updates.exit_price = args.exit_price;
      if (args.exit_date !== undefined) updates.exit_date = args.exit_date;
      if (args.notes !== undefined) updates.notes = args.notes;
      if (args.trade_grade !== undefined) updates.trade_grade = args.trade_grade;
      if (args.emotion_tag !== undefined) updates.emotion_tag = args.emotion_tag;
      if (args.lessons_learned !== undefined) updates.lessons_learned = args.lessons_learned;

      const { error } = await supabase
        .from("trades")
        .update(updates)
        .eq("id", args.trade_id)
        .eq("user_id", userId);
      if (error) return { error: error.message };
      return { success: true, updated_fields: Object.keys(updates) };
    }

    case "delete_trade": {
      const { error } = await supabase
        .from("trades")
        .delete()
        .eq("id", args.trade_id)
        .eq("user_id", userId);
      if (error) return { error: error.message };
      return { success: true };
    }

    case "set_goal": {
      const { data, error } = await supabase
        .from("goals")
        .insert({
          user_id: userId,
          goal_type: args.goal_type,
          target_type: args.target_type,
          target_value: args.target_value,
          start_date: args.start_date,
          end_date: args.end_date,
        })
        .select()
        .single();
      if (error) return { error: error.message };
      return { success: true, goal: data };
    }

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Get user auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAuth = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { messages } = await req.json();

    // First call: let AI decide if it needs tools
    let aiMessages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages,
    ];

    const firstResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: aiMessages,
        tools: TOOLS,
        stream: false,
      }),
    });

    if (!firstResponse.ok) {
      const status = firstResponse.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings → Workspace → Usage." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${status}`);
    }

    const firstData = await firstResponse.json();
    const firstChoice = firstData.choices?.[0];

    // Check if there are tool calls
    if (firstChoice?.message?.tool_calls && firstChoice.message.tool_calls.length > 0) {
      const toolCalls = firstChoice.message.tool_calls;
      const toolResults: any[] = [];
      const actionResults: any[] = [];

      for (const tc of toolCalls) {
        const args = typeof tc.function.arguments === "string" ? JSON.parse(tc.function.arguments) : tc.function.arguments;
        const result = await executeTool(tc.function.name, args, supabase, user.id);
        toolResults.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(result),
        });
        if (result.action === "navigate") {
          actionResults.push(result);
        }
      }

      // Second call: get final response with tool results, streaming
      aiMessages = [
        ...aiMessages,
        firstChoice.message,
        ...toolResults,
      ];

      const streamResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: aiMessages,
          stream: true,
        }),
      });

      if (!streamResponse.ok) throw new Error("Stream error");

      // Prepend action metadata as a special SSE event
      const encoder = new TextEncoder();
      const actionPrefix = actionResults.length > 0
        ? `data: ${JSON.stringify({ actions: actionResults })}\n\n`
        : "";

      const transformedStream = new ReadableStream({
        async start(controller) {
          if (actionPrefix) {
            controller.enqueue(encoder.encode(actionPrefix));
          }
          const reader = streamResponse.body!.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          controller.close();
        },
      });

      return new Response(transformedStream, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    // No tool calls - stream directly
    const streamResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: aiMessages,
        stream: true,
      }),
    });

    if (!streamResponse.ok) throw new Error("Stream error");

    return new Response(streamResponse.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("trading-agent error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
