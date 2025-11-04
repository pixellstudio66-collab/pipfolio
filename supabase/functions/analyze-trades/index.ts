import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { analysisType, timeRange } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    // Fetch user's trades
    const { data: trades, error: tradesError } = await supabase
      .from("trades")
      .select("*")
      .eq("user_id", user.id)
      .order("entry_date", { ascending: false });

    if (tradesError) throw tradesError;

    // Build AI prompt based on analysis type
    let systemPrompt = "";
    let userPrompt = "";

    if (analysisType === "weekly_summary") {
      systemPrompt = "You are an expert trading coach analyzing trading performance. Provide concise, actionable insights.";
      userPrompt = `Analyze these trading results and provide a weekly summary:
      
${JSON.stringify(trades, null, 2)}

Provide:
1. Overall performance (win rate, P/L, best/worst trades)
2. Pattern detection (time of day, instruments, strategies)
3. Top 3 strengths
4. Top 3 areas for improvement
5. One specific actionable recommendation

Keep it under 300 words.`;
    } else if (analysisType === "pattern_detection") {
      systemPrompt = "You are a data analyst specializing in trading pattern recognition.";
      userPrompt = `Analyze these trades for patterns:
      
${JSON.stringify(trades, null, 2)}

Identify:
1. Most profitable times/sessions
2. Best performing instruments
3. Most successful strategies
4. Common mistakes (if any mistake_tags present)
5. Risk-reward patterns

Be specific and data-driven.`;
    } else if (analysisType === "performance_analysis") {
      systemPrompt = "You are a trading performance analyst.";
      userPrompt = `Deep dive analysis of trading performance:
      
${JSON.stringify(trades, null, 2)}

Analyze:
1. Consistency metrics
2. Risk management effectiveness
3. Strategy execution quality
4. Emotional discipline (based on emotion_tag)
5. Improvement trajectory

Provide specific metrics and trends.`;
    }

    // Call Lovable AI
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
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
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded, please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add funds to your Lovable AI workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const aiData = await response.json();
    const analysis = aiData.choices[0].message.content;

    // Store the insight
    const { data: insight, error: insightError } = await supabase
      .from("ai_insights")
      .insert({
        user_id: user.id,
        insight_type: analysisType,
        content: analysis,
        start_date: timeRange?.start || null,
        end_date: timeRange?.end || null,
      })
      .select()
      .single();

    if (insightError) throw insightError;

    return new Response(JSON.stringify({ analysis, insight }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in analyze-trades function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
