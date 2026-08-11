import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

type Settings = {
  showPnl?: boolean;
  showBalance?: boolean;
  showTradeCount?: boolean;
  showStrategies?: boolean;
  showNotes?: boolean;
  showDrawdown?: boolean;
  showDates?: boolean;
  anonymous?: boolean;
  percentOnly?: boolean;
};

/** Sign-only outcome so we can show win/loss colours without leaking prices. */
function outcome(t: Record<string, unknown>): "win" | "loss" | "flat" | null {
  const entry = Number(t.entry_price);
  const exit = t.exit_price === null || t.exit_price === undefined ? null : Number(t.exit_price);
  if (exit === null || !Number.isFinite(entry)) return null;
  const long = (t.position_type as string) !== "short";
  const diff = long ? exit - entry : entry - exit;
  if (Math.abs(diff) < 1e-12) return "flat";
  return diff > 0 ? "win" : "loss";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const token = (url.searchParams.get("token") || "").trim();
    const password = url.searchParams.get("password") || "";
    if (!token || token.length > 128) return json({ error: "Missing token" }, 400);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    const { data: link, error } = await admin
      .from("share_links")
      .select("*")
      .eq("token", token)
      .maybeSingle();

    if (error) return json({ error: "Lookup failed" }, 500);
    if (!link || link.revoked || link.visibility === "private") return json({ error: "not_found" }, 404);
    if (link.expires_at && new Date(link.expires_at).getTime() < Date.now()) return json({ error: "expired" }, 410);

    if (link.password_hash) {
      if (!password) return json({ error: "password_required" }, 401);
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
      const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      if (hex !== link.password_hash) return json({ error: "bad_password" }, 401);
    }

    const s: Settings = link.settings ?? {};
    const showPnl = s.showPnl !== false;

    // Only the fields a given share is allowed to expose ever leave the server.
    const base = "id,entry_date,exit_date,instrument,position_type,trade_grade,session_tag";
    const priced = ",entry_price,exit_price,stop_loss,target,position_size,fees";
    const extra = (s.showStrategies ? ",strategy_tag,market_condition" : "") + (s.showNotes ? ",notes" : "");

    let q = admin
      .from("trades")
      .select(base + (showPnl ? priced : "") + extra)
      .eq("user_id", link.user_id)
      .order("entry_date", { ascending: true })
      .limit(5000);

    if (link.resource_type === "trade" && link.resource_id) q = q.eq("id", link.resource_id);

    const { data: rows, error: tErr } = await q;
    if (tErr) return json({ error: "Data unavailable" }, 500);

    const trades = (rows ?? []).map((t: Record<string, unknown>) => ({
      ...t,
      result: outcome(t),
      ...(showPnl ? {} : { entry_price: null, exit_price: null }),
    }));

    let startingBalance: number | null = null;
    if (s.showBalance) {
      const { data: rs } = await admin
        .from("risk_settings")
        .select("account_balance")
        .eq("user_id", link.user_id)
        .maybeSingle();
      startingBalance = rs?.account_balance ?? null;
    }

    await admin.rpc("increment_share_view", { _token: token });

    return json({
      share: {
        resource_type: link.resource_type,
        resource_id: link.resource_id,
        title: s.anonymous ? "Shared performance" : link.title,
        settings: s,
        permission: link.permission,
        created_at: link.created_at,
      },
      trades,
      startingBalance,
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
