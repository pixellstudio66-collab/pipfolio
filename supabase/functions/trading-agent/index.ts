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
      description: "Log a new trade into the journal.",
      parameters: {
        type: "object",
        properties: {
          instrument: { type: "string", description: "Trading pair/symbol e.g. EURUSD, XAUUSD, NAS100" },
          position_type: { type: "string", enum: ["buy", "sell"] },
          entry_price: { type: "number" },
          exit_price: { type: "number" },
          stop_loss: { type: "number" },
          target: { type: "number" },
          position_size: { type: "number" },
          entry_date: { type: "string", description: "YYYY-MM-DD" },
          exit_date: { type: "string" },
          strategy_tag: { type: "string" },
          session_tag: { type: "string", enum: ["london", "new_york", "asian", "overlap"] },
          emotion_tag: { type: "string" },
          notes: { type: "string" },
        },
        required: ["instrument", "position_type", "entry_price", "position_size", "entry_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_trades",
      description: "Query and analyze trade history with filters.",
      parameters: {
        type: "object",
        properties: {
          filter: { type: "string", enum: ["all", "today", "this_week", "this_month", "last_month", "by_instrument", "by_strategy", "winners", "losers"] },
          instrument: { type: "string" },
          strategy: { type: "string" },
          limit: { type: "number", default: 20 },
        },
        required: ["filter"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "write_journal",
      description: "Create a daily journal entry.",
      parameters: {
        type: "object",
        properties: {
          entry_date: { type: "string" },
          content: { type: "string", description: "Journal content in HTML" },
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
          period: { type: "string", enum: ["today", "this_week", "this_month", "all_time"] },
        },
        required: ["period"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "navigate",
      description: "Navigate the user to a specific page.",
      parameters: {
        type: "object",
        properties: {
          page: {
            type: "string",
            enum: ["dashboard", "journal", "journal/new", "calendar", "goals", "notes", "risk", "ai-insights", "backtesting", "strategy-vault", "gallery", "themes", "trading-rules", "analytics", "screener", "charts", "import", "stats"],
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
          trade_id: { type: "string" },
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
      description: "Delete a trade by ID. Ask confirmation first.",
      parameters: {
        type: "object",
        properties: { trade_id: { type: "string" } },
        required: ["trade_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "set_goal",
      description: "Create a new trading goal.",
      parameters: {
        type: "object",
        properties: {
          goal_type: { type: "string" },
          target_type: { type: "string" },
          target_value: { type: "number" },
          start_date: { type: "string" },
          end_date: { type: "string" },
        },
        required: ["goal_type", "target_type", "target_value", "start_date", "end_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "upload_to_gallery",
      description: "Upload a user-provided file (image/video) to the Trading Gallery. Use when user attaches a file and wants it in the gallery.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Title for the gallery item" },
          description: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
          file_name: { type: "string", description: "The original file name from the attachment" },
          media_type: { type: "string", enum: ["image", "video"] },
        },
        required: ["title", "file_name", "media_type"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "upload_to_strategy_vault",
      description: "Upload a file to the Strategy Vault. Use when user attaches a strategy screenshot, PDF, or note file.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          category: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
          file_name: { type: "string" },
          type: { type: "string", enum: ["image", "pdf", "text", "video"] },
        },
        required: ["title", "file_name", "type"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_risk_settings",
      description: "Get the user's current risk management settings (account balance, max risk per trade, daily loss limit).",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "update_risk_settings",
      description: "Update risk management settings.",
      parameters: {
        type: "object",
        properties: {
          account_balance: { type: "number" },
          max_risk_per_trade_percent: { type: "number" },
          daily_loss_limit_percent: { type: "number" },
          max_position_size_percent: { type: "number" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_journal",
      description: "Search journal entries by date range or keyword.",
      parameters: {
        type: "object",
        properties: {
          date: { type: "string", description: "Specific date YYYY-MM-DD" },
          period: { type: "string", enum: ["today", "this_week", "this_month"] },
          limit: { type: "number", default: 5 },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_goals",
      description: "Get the user's trading goals and progress.",
      parameters: {
        type: "object",
        properties: {
          active_only: { type: "boolean", default: true },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_risk",
      description: "Calculate position size based on risk parameters.",
      parameters: {
        type: "object",
        properties: {
          account_balance: { type: "number" },
          risk_percent: { type: "number" },
          entry_price: { type: "number" },
          stop_loss: { type: "number" },
        },
        required: ["account_balance", "risk_percent", "entry_price", "stop_loss"],
      },
    },
  },
];

const SYSTEM_PROMPT = `You are **Lucerra AI**, the ultimate trading assistant built into the Lucerra Trading Journal. You are an intelligent agent that can execute actions on behalf of the user.

## Your Capabilities:
- **Log trades**: Enter new trades with full details
- **Query trades**: Search and analyze trade history
- **Write journals**: Create daily trading journal entries
- **Get statistics**: Pull performance metrics
- **Navigate**: Open any page in the app
- **Update/Delete trades**: Modify or remove trade entries
- **Set goals**: Create trading goals and targets
- **Upload to Gallery**: Save images/videos to Trading Gallery
- **Upload to Strategy Vault**: Save strategy files, screenshots, PDFs
- **Risk Management**: View/update risk settings, calculate position sizes
- **Query journals**: Search past journal entries
- **Query goals**: Check goal progress

## File Attachments:
When the user includes file attachments in their message, you can:
- Upload them to the Trading Gallery (images/videos)
- Upload them to the Strategy Vault (screenshots, PDFs, notes)
- Use them as trade screenshots
Always ask WHERE they want the file if unclear.

## Personality:
- Concise, professional, trading-savvy
- Use trading terminology naturally
- Proactively suggest insights when showing data
- Always confirm before destructive actions
- Use emoji sparingly: ✅ ❌ 📊 📈 📉 🎯 ⚠️

## Rules:
- Today's date is ${new Date().toISOString().split("T")[0]}
- Default position_size to 0.01 if not specified
- Default entry_date to today if not specified
- When showing trades, calculate P/L where possible`;

async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  supabase: ReturnType<typeof createClient>,
  userId: string
) {
  switch (toolName) {
    case "log_trade": {
      const { data, error } = await supabase.from("trades").insert({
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
      }).select().single();
      if (error) return { error: error.message };
      return { success: true, trade: data };
    }

    case "query_trades": {
      let query = supabase.from("trades").select("*").eq("user_id", userId)
        .order("entry_date", { ascending: false }).limit(args.limit as number || 20);
      const now = new Date();
      const today = now.toISOString().split("T")[0];
      switch (args.filter) {
        case "today": query = query.eq("entry_date", today); break;
        case "this_week": {
          const ws = new Date(now); ws.setDate(now.getDate() - now.getDay());
          query = query.gte("entry_date", ws.toISOString().split("T")[0]); break;
        }
        case "this_month":
          query = query.gte("entry_date", `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-01`); break;
        case "by_instrument":
          if (args.instrument) query = query.ilike("instrument", `%${args.instrument}%`); break;
        case "by_strategy":
          if (args.strategy) query = query.ilike("strategy_tag", `%${args.strategy}%`); break;
        case "winners": case "losers":
          query = query.not("exit_price", "is", null); break;
      }
      const { data, error } = await query;
      if (error) return { error: error.message };
      let trades = data || [];
      if (args.filter === "winners") trades = trades.filter((t: any) => t.exit_price && (t.position_type === "buy" ? t.exit_price > t.entry_price : t.exit_price < t.entry_price));
      else if (args.filter === "losers") trades = trades.filter((t: any) => t.exit_price && (t.position_type === "buy" ? t.exit_price < t.entry_price : t.exit_price > t.entry_price));
      return { count: trades.length, trades: trades.map((t: any) => ({ id: t.id, instrument: t.instrument, type: t.position_type, entry: t.entry_price, exit: t.exit_price, size: t.position_size, date: t.entry_date, strategy: t.strategy_tag, session: t.session_tag, emotion: t.emotion_tag, grade: t.trade_grade, notes: t.notes?.substring(0, 100) })) };
    }

    case "write_journal": {
      const { data, error } = await supabase.from("journal_entries").insert({
        user_id: userId,
        entry_date: args.entry_date || new Date().toISOString().split("T")[0],
        content: args.content,
      }).select().single();
      if (error) return { error: error.message };
      return { success: true, entry: { id: data.id, date: data.entry_date } };
    }

    case "get_stats": {
      let query = supabase.from("trades").select("*").eq("user_id", userId);
      const now = new Date();
      const today = now.toISOString().split("T")[0];
      switch (args.period) {
        case "today": query = query.eq("entry_date", today); break;
        case "this_week": { const ws = new Date(now); ws.setDate(now.getDate()-now.getDay()); query = query.gte("entry_date", ws.toISOString().split("T")[0]); break; }
        case "this_month": query = query.gte("entry_date", `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-01`); break;
      }
      const { data: trades, error } = await query;
      if (error) return { error: error.message };
      if (!trades?.length) return { total_trades: 0, message: "No trades found for this period" };
      const closed = trades.filter((t: any) => t.exit_price != null);
      const winners = closed.filter((t: any) => t.position_type === "buy" ? t.exit_price > t.entry_price : t.exit_price < t.entry_price);
      const pnls = closed.map((t: any) => (t.position_type === "buy" ? t.exit_price - t.entry_price : t.entry_price - t.exit_price) * t.position_size);
      const totalPnl = pnls.reduce((s: number, v: number) => s + v, 0);
      return { total_trades: trades.length, closed_trades: closed.length, open_trades: trades.length - closed.length, win_rate: closed.length > 0 ? ((winners.length/closed.length)*100).toFixed(1)+"%" : "N/A", winners: winners.length, losers: closed.length - winners.length, total_pnl: totalPnl.toFixed(2), avg_pnl: pnls.length ? (totalPnl/pnls.length).toFixed(2) : "0", instruments_traded: [...new Set(trades.map((t: any) => t.instrument))], strategies_used: [...new Set(trades.map((t: any) => t.strategy_tag).filter(Boolean))] };
    }

    case "navigate":
      return { action: "navigate", page: `/${args.page}` };

    case "update_trade": {
      const updates: Record<string, unknown> = {};
      for (const k of ["exit_price","exit_date","notes","trade_grade","emotion_tag","lessons_learned"]) {
        if ((args as any)[k] !== undefined) updates[k] = (args as any)[k];
      }
      const { error } = await supabase.from("trades").update(updates).eq("id", args.trade_id).eq("user_id", userId);
      if (error) return { error: error.message };
      return { success: true, updated_fields: Object.keys(updates) };
    }

    case "delete_trade": {
      const { error } = await supabase.from("trades").delete().eq("id", args.trade_id).eq("user_id", userId);
      if (error) return { error: error.message };
      return { success: true };
    }

    case "set_goal": {
      const { data, error } = await supabase.from("goals").insert({
        user_id: userId, goal_type: args.goal_type, target_type: args.target_type,
        target_value: args.target_value, start_date: args.start_date, end_date: args.end_date,
      }).select().single();
      if (error) return { error: error.message };
      return { success: true, goal: data };
    }

    case "upload_to_gallery": {
      // The actual file upload happens client-side. This creates the DB record.
      return { action: "upload_to_gallery", file_name: args.file_name, title: args.title, description: args.description || "", tags: args.tags || [], media_type: args.media_type };
    }

    case "upload_to_strategy_vault": {
      return { action: "upload_to_strategy_vault", file_name: args.file_name, title: args.title, category: args.category || "", tags: args.tags || [], type: args.type };
    }

    case "get_risk_settings": {
      const { data, error } = await supabase.from("risk_settings").select("*").eq("user_id", userId).maybeSingle();
      if (error) return { error: error.message };
      if (!data) return { message: "No risk settings configured yet. Would you like to set them up?" };
      return { account_balance: data.account_balance, max_risk_per_trade: data.max_risk_per_trade_percent + "%", daily_loss_limit: data.daily_loss_limit_percent + "%", max_position_size: data.max_position_size_percent + "%" };
    }

    case "update_risk_settings": {
      const updates: Record<string, unknown> = {};
      if (args.account_balance !== undefined) updates.account_balance = args.account_balance;
      if (args.max_risk_per_trade_percent !== undefined) updates.max_risk_per_trade_percent = args.max_risk_per_trade_percent;
      if (args.daily_loss_limit_percent !== undefined) updates.daily_loss_limit_percent = args.daily_loss_limit_percent;
      if (args.max_position_size_percent !== undefined) updates.max_position_size_percent = args.max_position_size_percent;
      const { data: existing } = await supabase.from("risk_settings").select("id").eq("user_id", userId).maybeSingle();
      if (existing) {
        const { error } = await supabase.from("risk_settings").update(updates).eq("user_id", userId);
        if (error) return { error: error.message };
      } else {
        const { error } = await supabase.from("risk_settings").insert({ user_id: userId, ...updates });
        if (error) return { error: error.message };
      }
      return { success: true, updated: Object.keys(updates) };
    }

    case "query_journal": {
      let query = supabase.from("journal_entries").select("*").eq("user_id", userId).order("entry_date", { ascending: false }).limit(args.limit as number || 5);
      const now = new Date();
      if (args.date) query = query.eq("entry_date", args.date);
      else if (args.period === "today") query = query.eq("entry_date", now.toISOString().split("T")[0]);
      else if (args.period === "this_week") { const ws = new Date(now); ws.setDate(now.getDate()-now.getDay()); query = query.gte("entry_date", ws.toISOString().split("T")[0]); }
      else if (args.period === "this_month") query = query.gte("entry_date", `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-01`);
      const { data, error } = await query;
      if (error) return { error: error.message };
      return { count: data?.length || 0, entries: (data || []).map((e: any) => ({ id: e.id, date: e.entry_date, preview: e.content?.substring(0, 200) })) };
    }

    case "query_goals": {
      const now = new Date().toISOString().split("T")[0];
      let query = supabase.from("goals").select("*").eq("user_id", userId).order("created_at", { ascending: false });
      if (args.active_only) query = query.gte("end_date", now);
      const { data, error } = await query;
      if (error) return { error: error.message };
      return { count: data?.length || 0, goals: (data || []).map((g: any) => ({ id: g.id, type: g.goal_type, target_type: g.target_type, target_value: g.target_value, start: g.start_date, end: g.end_date })) };
    }

    case "calculate_risk": {
      const balance = args.account_balance as number;
      const riskPct = args.risk_percent as number;
      const entry = args.entry_price as number;
      const sl = args.stop_loss as number;
      const riskAmount = balance * (riskPct / 100);
      const pipDiff = Math.abs(entry - sl);
      const positionSize = pipDiff > 0 ? riskAmount / pipDiff : 0;
      return { account_balance: balance, risk_percent: riskPct, risk_amount: riskAmount.toFixed(2), entry_price: entry, stop_loss: sl, pip_distance: pipDiff.toFixed(5), recommended_position_size: positionSize.toFixed(4) };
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

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAuth = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { messages } = await req.json();

    let aiMessages = [{ role: "system", content: SYSTEM_PROMPT }, ...messages];

    const firstResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: aiMessages, tools: TOOLS, stream: false }),
    });

    if (!firstResponse.ok) {
      const status = firstResponse.status;
      if (status === 429) return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${status}`);
    }

    const firstData = await firstResponse.json();
    const firstChoice = firstData.choices?.[0];

    if (firstChoice?.message?.tool_calls?.length > 0) {
      const toolCalls = firstChoice.message.tool_calls;
      const toolResults: any[] = [];
      const actionResults: any[] = [];

      for (const tc of toolCalls) {
        const args = typeof tc.function.arguments === "string" ? JSON.parse(tc.function.arguments) : tc.function.arguments;
        const result = await executeTool(tc.function.name, args, supabase, user.id);
        toolResults.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(result) });
        if (result.action) actionResults.push(result);
      }

      aiMessages = [...aiMessages, firstChoice.message, ...toolResults];

      const streamResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: aiMessages, stream: true }),
      });

      if (!streamResponse.ok) throw new Error("Stream error");

      const encoder = new TextEncoder();
      const actionPrefix = actionResults.length > 0 ? `data: ${JSON.stringify({ actions: actionResults })}\n\n` : "";

      const transformedStream = new ReadableStream({
        async start(controller) {
          if (actionPrefix) controller.enqueue(encoder.encode(actionPrefix));
          const reader = streamResponse.body!.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          controller.close();
        },
      });

      return new Response(transformedStream, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
    }

    // No tool calls — stream directly
    const streamResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: aiMessages, stream: true }),
    });

    if (!streamResponse.ok) throw new Error("Stream error");

    return new Response(streamResponse.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
  } catch (e) {
    console.error("trading-agent error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
