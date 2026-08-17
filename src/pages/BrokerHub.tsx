import { useEffect, useMemo, useState } from "react";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  RefreshCw,
  Trash2,
  Loader2,
  AlertCircle,
  Lock,
  Server,
  Hash,
  Wallet,
  X,
  Radio,
  ArrowUpRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ConnectorPanel } from "@/components/broker/ConnectorPanel";

interface BrokerAccount {
  id: string;
  account_name: string;
  broker_name: string | null;
  server_name: string | null;
  login_id: string | null;
  platform: string;
  account_type: string;
  metaapi_account_id: string | null;
  balance: number | null;
  equity: number | null;
  margin: number | null;
  free_margin: number | null;
  leverage: number | null;
  connection_status: string | null;
  last_error: string | null;
  open_positions_count: number | null;
  last_sync_at: string | null;
  total_trades_imported: number | null;
  created_at: string;
}

const PLATFORMS = [
  { id: "mt5", label: "MetaTrader 5", code: "MT5", live: true },
  { id: "mt4", label: "MetaTrader 4", code: "MT4", live: true },
  { id: "ctrader", label: "cTrader", code: "CTR", live: false },
  { id: "dxtrade", label: "DXTrade", code: "DXT", live: false },
  { id: "binance", label: "Binance", code: "BNC", live: false },
  { id: "bybit", label: "Bybit", code: "BYB", live: false },
  { id: "okx", label: "OKX", code: "OKX", live: false },
  { id: "ibkr", label: "Interactive Brokers", code: "IBK", live: false },
];

// ---- Design tokens (scoped inline styles) ----
const F_SERIF = "'Fraunces', ui-serif, Georgia, serif";
const F_MONO = "'JetBrains Mono', ui-monospace, monospace";
const F_SANS = "'Instrument Sans', ui-sans-serif, system-ui";
const AMBER = "#F5A524";
const IVORY = "#EDE7DA";
const OBSIDIAN = "#0A0908";

const fmt = (n: number | null | undefined, digits = 2) =>
  n == null || isNaN(n as number) ? "—" : Number(n).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });

const statusMeta = (s: string | null) => {
  const v = (s || "").toLowerCase();
  if (v === "connected") return { dot: "#3FD9A4", label: "LIVE", pulse: true };
  if (v.includes("deploy")) return { dot: AMBER, label: "DEPLOYING", pulse: true };
  if (v.includes("disconnect") || v.includes("fail") || v.includes("error"))
    return { dot: "#F87171", label: "OFFLINE", pulse: false };
  return { dot: "#71717A", label: (s || "UNKNOWN").toUpperCase(), pulse: false };
};

// Decorative corner brackets — mission control aesthetic
const Corners = ({ color = "rgba(237,231,218,0.35)" }: { color?: string }) => (
  <>
    {["top-0 left-0", "top-0 right-0", "bottom-0 left-0", "bottom-0 right-0"].map((pos, i) => (
      <span
        key={i}
        aria-hidden
        className={`pointer-events-none absolute ${pos} w-3 h-3`}
        style={{
          borderColor: color,
          borderTopWidth: pos.includes("top") ? 1 : 0,
          borderBottomWidth: pos.includes("bottom") ? 1 : 0,
          borderLeftWidth: pos.includes("left") ? 1 : 0,
          borderRightWidth: pos.includes("right") ? 1 : 0,
          borderStyle: "solid",
        }}
      />
    ))}
  </>
);

// Ticker tape — live scanline of connected accounts
const TickerTape = ({ accounts }: { accounts: BrokerAccount[] }) => {
  const items = useMemo(() => {
    const list = accounts.length
      ? accounts.flatMap((a) => [
          { k: "ACCT", v: `#${a.login_id ?? "----"}` },
          { k: "EQ", v: fmt(a.equity) },
          { k: "BAL", v: fmt(a.balance) },
          { k: "OPEN", v: String(a.open_positions_count ?? 0) },
          { k: a.platform.toUpperCase(), v: a.server_name || "—" },
        ])
      : [
          { k: "STATUS", v: "AWAITING HANDSHAKE" },
          { k: "SYS", v: "METAAPI GATEWAY" },
          { k: "TLS", v: "1.3 ENCRYPTED" },
          { k: "MODE", v: "READ-ONLY / INVESTOR" },
        ];
    return [...list, ...list, ...list];
  }, [accounts]);

  return (
    <div
      className="relative overflow-hidden border-y"
      style={{ borderColor: "rgba(237,231,218,0.08)", background: "rgba(245,165,36,0.03)" }}
    >
      <div className="flex whitespace-nowrap py-2" style={{ animation: "pf-marquee 60s linear infinite" }}>
        {items.map((it, i) => (
          <span key={i} className="mx-6 inline-flex items-center gap-2 text-[11px]" style={{ fontFamily: F_MONO }}>
            <span style={{ color: AMBER, letterSpacing: "0.15em" }}>◇ {it.k}</span>
            <span style={{ color: IVORY, opacity: 0.75 }}>{it.v}</span>
          </span>
        ))}
      </div>
      <style>{`@keyframes pf-marquee { from{transform:translateX(0)} to{transform:translateX(-33.333%)} }`}</style>
    </div>
  );
};

const BrokerHubContent = () => {
  const { isCollapsed, isMobile } = useSidebarState();
  const sidebarWidth = isMobile ? "0px" : isCollapsed ? "64px" : "260px";
  const queryClient = useQueryClient();

  const [accounts, setAccounts] = useState<BrokerAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConnect, setShowConnect] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string>("mt5");
  const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());

  const [form, setForm] = useState({
    broker_name: "",
    server: "",
    login: "",
    password: "",
    platform: "mt5",
  });
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadAccounts = async () => {
    const { data, error } = await supabase
      .from("broker_accounts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error("Failed to load accounts");
    else setAccounts((data || []) as BrokerAccount[]);
    setLoading(false);
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    if (accounts.length === 0) return;
    const infoInterval = setInterval(() => {
      accounts
        .filter((a) => a.metaapi_account_id && a.connection_status !== "disconnected")
        .forEach((a) => refreshInfo(a.id, true));
    }, 20000);
    const tradeInterval = setInterval(() => {
      accounts
        .filter((a) => a.metaapi_account_id && (a.connection_status || "").toLowerCase() === "connected")
        .forEach((a) => syncTrades(a.id, true));
    }, 30000);
    return () => {
      clearInterval(infoInterval);
      clearInterval(tradeInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts.map((a) => `${a.id}:${a.connection_status}`).join(",")]);

  const openConnect = (platformId: string) => {
    const p = PLATFORMS.find((x) => x.id === platformId);
    if (!p?.live) {
      toast.info(`${p?.label} integration coming soon`);
      return;
    }
    setForm({ broker_name: "", server: "", login: "", password: "", platform: platformId });
    setSelectedPlatform(platformId);
    setShowConnect(true);
  };

  const handleConnect = async () => {
    if (!form.server.trim() || !form.login.trim() || !form.password.trim()) {
      toast.error("Server, login, and investor password are required");
      return;
    }
    setConnecting(true);
    try {
      const { data, error } = await supabase.functions.invoke("metaapi-sync", {
        body: {
          action: "create_account",
          broker_name: form.broker_name || form.server.split("-")[0],
          server: form.server.trim(),
          login: form.login.trim(),
          password: form.password,
          platform: form.platform,
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success((data as any)?.message || "Account connected");
      setShowConnect(false);
      setForm({ broker_name: "", server: "", login: "", password: "", platform: "mt5" });
      await loadAccounts();
    } catch (e: any) {
      toast.error(e?.message || "Failed to connect account");
    } finally {
      setConnecting(false);
    }
  };

  const refreshInfo = async (id: string, silent = false) => {
    try {
      const { data, error } = await supabase.functions.invoke("metaapi-sync", {
        body: { action: "account_info", accountId: id },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      if (!silent) toast.success("Account refreshed");
      await loadAccounts();
    } catch (e: any) {
      if (!silent) toast.error(e?.message || "Refresh failed");
    }
  };

  const syncTrades = async (id: string, silent = false) => {
    if (!silent) setBusy(id);
    try {
      const { data, error } = await supabase.functions.invoke("metaapi-sync", {
        body: { action: "sync_trades", accountId: id },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      if (!silent) toast.success((data as any)?.message || "Synced");
      queryClient.invalidateQueries({ queryKey: ["trades"] });
      if (!silent) await loadAccounts();
    } catch (e: any) {
      if (!silent) toast.error(e?.message || "Sync failed");
    } finally {
      if (!silent) setBusy(null);
    }
  };

  const disconnect = async (id: string) => {
    if (!confirm("Disconnect this account? Imported trades will remain in your journal.")) return;
    setBusy(id);
    try {
      const { data, error } = await supabase.functions.invoke("metaapi-sync", {
        body: { action: "delete_account", accountId: id },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success("Disconnected");
      await loadAccounts();
    } catch (e: any) {
      toast.error(e?.message || "Failed to disconnect");
    } finally {
      setBusy(null);
    }
  };

  const totalEquity = accounts.reduce((s, a) => s + (a.equity || 0), 0);
  const totalOpen = accounts.reduce((s, a) => s + (a.open_positions_count || 0), 0);
  const liveCount = accounts.filter((a) => (a.connection_status || "").toLowerCase() === "connected").length;

  return (
    <div className="min-h-screen relative" style={{ background: OBSIDIAN, color: IVORY, fontFamily: F_SANS }}>
      {/* Grain + scanline atmosphere */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-[0.06] mix-blend-overlay z-[1]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(circle at 15% 0%, rgba(245,165,36,0.08), transparent 40%), radial-gradient(circle at 85% 100%, rgba(124,58,237,0.10), transparent 45%)",
        }}
      />

      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300 relative z-10">
        <DashboardHeader />

        {/* ============ MASTHEAD ============ */}
        <section className="relative overflow-hidden" style={{ borderBottom: "1px solid rgba(237,231,218,0.08)" }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-8">
            {/* meta row */}
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.3em] mb-8" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.45)" }}>
              <div className="flex items-center gap-4">
                <span style={{ color: AMBER }}>§ 01</span>
                <span>Broker · Hub</span>
                <span className="hidden sm:inline">/ Terminal Uplink</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="hidden sm:inline">{now.toISOString().slice(0, 19).replace("T", " ")}Z</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="relative flex w-1.5 h-1.5">
                    <span className="absolute inset-0 rounded-full animate-ping" style={{ background: AMBER, opacity: 0.6 }} />
                    <span className="rounded-full w-1.5 h-1.5" style={{ background: AMBER }} />
                  </span>
                  METAAPI · ONLINE
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
                className="lg:col-span-8"
              >
                <div className="text-[11px] uppercase tracking-[0.4em] mb-3" style={{ color: AMBER, fontFamily: F_MONO }}>
                  Live · Auto-Sync · MT4 / MT5
                </div>
                <h1
                  className="leading-[0.9] tracking-tight"
                  style={{
                    fontFamily: F_SERIF,
                    fontSize: "clamp(3rem, 8vw, 6.5rem)",
                    fontWeight: 400,
                    fontVariationSettings: "'opsz' 144, 'SOFT' 30",
                  }}
                >
                  Your brokers,
                  <br />
                  <em style={{ color: AMBER, fontStyle: "italic", fontWeight: 300 }}>on the record.</em>
                </h1>
                <p className="mt-6 max-w-xl text-sm leading-relaxed" style={{ color: "rgba(237,231,218,0.65)" }}>
                  Paste your investor password once. Every fill, modification, partial close, and equity tick
                  mirrors into Pipfolio — journaled, analyzed, replayable. Read-only. Encrypted end-to-end.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    onClick={() => openConnect("mt5")}
                    className="group relative inline-flex items-center gap-2 px-6 py-3 text-sm uppercase tracking-[0.2em] transition-all"
                    style={{
                      fontFamily: F_MONO,
                      background: AMBER,
                      color: OBSIDIAN,
                      fontWeight: 600,
                    }}
                  >
                    <Plus className="w-4 h-4" strokeWidth={2.5} />
                    Establish Uplink
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                  <button
                    onClick={() => openConnect("mt4")}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm uppercase tracking-[0.2em] border transition-colors"
                    style={{ fontFamily: F_MONO, borderColor: "rgba(237,231,218,0.25)", color: IVORY }}
                  >
                    <Radio className="w-4 h-4" />
                    MT4 Handshake
                  </button>
                </div>
              </motion.div>

              {/* Portfolio readout — mission control gauge */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
                className="lg:col-span-4 relative p-6"
                style={{
                  background: "rgba(237,231,218,0.02)",
                  border: "1px solid rgba(237,231,218,0.10)",
                }}
              >
                <Corners />
                <div className="text-[10px] uppercase tracking-[0.3em] flex justify-between mb-6" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>
                  <span>Aggregate Readout</span>
                  <span style={{ color: AMBER }}>◈</span>
                </div>
                <div className="space-y-5">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>Combined Equity</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span style={{ fontFamily: F_SERIF, fontSize: "2.75rem", fontWeight: 400, lineHeight: 1, fontVariationSettings: "'opsz' 144" }}>
                        {fmt(totalEquity)}
                      </span>
                      <span className="text-xs" style={{ fontFamily: F_MONO, color: AMBER }}>USD</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-4" style={{ borderTop: "1px dashed rgba(237,231,218,0.12)" }}>
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>Live</div>
                      <div style={{ fontFamily: F_MONO, fontSize: "1.5rem", color: liveCount > 0 ? "#3FD9A4" : IVORY }}>
                        {liveCount.toString().padStart(2, "0")}
                        <span className="text-xs opacity-40"> / {accounts.length.toString().padStart(2, "0")}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>Open Pos.</div>
                      <div style={{ fontFamily: F_MONO, fontSize: "1.5rem" }}>{totalOpen.toString().padStart(2, "0")}</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        <TickerTape accounts={accounts} />

        {/* ============ SELF-HOSTED CONNECTOR ============ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-12">
          <SectionHeading
            eyebrow="§ 01B"
            title="Self-Hosted Connector"
            subtitle="Your own MT5 terminal, read-only, streaming straight into Pipfolio."
          />
          <ConnectorPanel />
        </section>

        {/* ============ CONNECTED ACCOUNTS ============ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
          <SectionHeading eyebrow="§ 02" title="Active Uplinks" subtitle={loading ? "Handshaking…" : `${accounts.length} account${accounts.length === 1 ? "" : "s"} on the wire`} />

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: AMBER }} />
            </div>
          ) : accounts.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-8">
              {accounts.map((a, idx) => {
                const s = statusMeta(a.connection_status);
                const pnl = (a.equity || 0) - (a.balance || 0);
                const pnlPositive = pnl >= 0;
                return (
                  <motion.article
                    key={a.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                    className="relative p-6 group"
                    style={{
                      background: "linear-gradient(180deg, rgba(237,231,218,0.03), rgba(237,231,218,0.005))",
                      border: "1px solid rgba(237,231,218,0.10)",
                    }}
                  >
                    <Corners color={s.dot + "80"} />

                    {/* Header */}
                    <div className="flex items-start justify-between gap-4 pb-5" style={{ borderBottom: "1px dashed rgba(237,231,218,0.10)" }}>
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-[0.3em] mb-2" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>
                          {a.platform.toUpperCase()} · #{a.login_id}
                        </div>
                        <h3 className="truncate" style={{ fontFamily: F_SERIF, fontSize: "1.75rem", fontWeight: 400, lineHeight: 1.1 }}>
                          {a.broker_name || a.server_name || "Unnamed Broker"}
                        </h3>
                        <div className="text-xs mt-1" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.45)" }}>
                          {a.server_name}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0" style={{ fontFamily: F_MONO }}>
                        <span className="relative flex w-2 h-2">
                          {s.pulse && <span className="absolute inset-0 rounded-full animate-ping" style={{ background: s.dot, opacity: 0.5 }} />}
                          <span className="rounded-full w-2 h-2" style={{ background: s.dot }} />
                        </span>
                        <span className="text-[10px] tracking-[0.25em]" style={{ color: s.dot }}>{s.label}</span>
                      </div>
                    </div>

                    {/* Big equity readout */}
                    <div className="pt-5 pb-4 grid grid-cols-5 gap-4">
                      <div className="col-span-3">
                        <div className="text-[10px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>Equity</div>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span style={{ fontFamily: F_SERIF, fontSize: "2.25rem", fontWeight: 400, fontVariationSettings: "'opsz' 144", letterSpacing: "-0.02em" }}>
                            {fmt(a.equity)}
                          </span>
                        </div>
                        <div className="mt-1 text-xs inline-flex items-center gap-1.5" style={{ fontFamily: F_MONO, color: pnlPositive ? "#3FD9A4" : "#F87171" }}>
                          <span>{pnlPositive ? "▲" : "▼"}</span>
                          <span>{fmt(Math.abs(pnl))}</span>
                          <span style={{ opacity: 0.5 }}>floating</span>
                        </div>
                      </div>
                      <div className="col-span-2 flex flex-col justify-between border-l pl-4" style={{ borderColor: "rgba(237,231,218,0.10)" }}>
                        <Stat label="Balance" value={fmt(a.balance)} />
                        <Stat label="Free Margin" value={fmt(a.free_margin)} />
                      </div>
                    </div>

                    {/* Micro grid */}
                    <div className="grid grid-cols-4 gap-3 py-4" style={{ borderTop: "1px dashed rgba(237,231,218,0.10)", borderBottom: "1px dashed rgba(237,231,218,0.10)" }}>
                      <Micro label="Margin" value={fmt(a.margin)} />
                      <Micro label="Lev." value={a.leverage ? `1:${a.leverage}` : "—"} />
                      <Micro label="Open" value={String(a.open_positions_count ?? 0)} />
                      <Micro label="Import" value={String(a.total_trades_imported ?? 0)} />
                    </div>

                    {/* Footer meta */}
                    <div className="pt-4 flex flex-wrap items-center justify-between gap-3 text-[10px] uppercase tracking-[0.2em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.45)" }}>
                      <span>
                        {a.last_sync_at ? `Last tick · ${new Date(a.last_sync_at).toLocaleTimeString()}` : "Awaiting first tick"}
                      </span>
                      <span>◇ Poll 30s</span>
                    </div>

                    {a.last_error && (
                      <div className="mt-3 text-[11px] flex items-start gap-2 p-2.5" style={{ background: "rgba(248,113,113,0.06)", border: "1px solid rgba(248,113,113,0.20)", color: "#FCA5A5", fontFamily: F_MONO }}>
                        <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span className="break-all">{a.last_error}</span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-5 flex flex-wrap gap-2">
                      <ActionBtn onClick={() => refreshInfo(a.id)} disabled={busy === a.id}>
                        <RefreshCw className="w-3.5 h-3.5" /> Refresh
                      </ActionBtn>
                      <ActionBtn
                        primary
                        onClick={() => syncTrades(a.id)}
                        disabled={busy === a.id || a.connection_status !== "connected"}
                      >
                        {busy === a.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Radio className="w-3.5 h-3.5" />}
                        Force Sync
                      </ActionBtn>
                      <ActionBtn danger onClick={() => disconnect(a.id)} disabled={busy === a.id} className="ml-auto">
                        <Trash2 className="w-3.5 h-3.5" /> Sever
                      </ActionBtn>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-8 relative p-10 text-center"
              style={{ border: "1px dashed rgba(237,231,218,0.15)" }}
            >
              <Corners />
              <div className="text-[10px] uppercase tracking-[0.35em] mb-4" style={{ fontFamily: F_MONO, color: AMBER }}>
                No uplinks established
              </div>
              <p className="max-w-md mx-auto text-sm" style={{ color: "rgba(237,231,218,0.6)" }}>
                Connect your first MT5 or MT4 account below and every trade you place will be journaled
                the moment your broker confirms the fill.
              </p>
            </motion.div>
          )}
        </section>

        {/* ============ PLATFORM DIRECTORY ============ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-20">
          <SectionHeading eyebrow="§ 03" title="Broker Directory" subtitle="Choose a gateway. MetaApi handles the encrypted handshake." />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-8">
            {PLATFORMS.map((p, i) => (
              <motion.button
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                whileHover={{ y: -4 }}
                onClick={() => openConnect(p.id)}
                className="relative text-left p-5 transition-all group"
                style={{
                  background: p.live ? "rgba(245,165,36,0.03)" : "rgba(237,231,218,0.02)",
                  border: "1px solid rgba(237,231,218,0.10)",
                  cursor: p.live ? "pointer" : "not-allowed",
                  opacity: p.live ? 1 : 0.55,
                }}
              >
                <Corners color={p.live ? "rgba(245,165,36,0.6)" : "rgba(237,231,218,0.25)"} />
                <div className="flex items-start justify-between mb-6">
                  <span className="text-[10px] uppercase tracking-[0.3em]" style={{ fontFamily: F_MONO, color: p.live ? AMBER : "rgba(237,231,218,0.45)" }}>
                    {p.code}
                  </span>
                  <span className="text-[9px] uppercase tracking-[0.3em]" style={{ fontFamily: F_MONO, color: p.live ? "#3FD9A4" : "rgba(237,231,218,0.4)" }}>
                    {p.live ? "● Live" : "○ Soon"}
                  </span>
                </div>
                <h4 style={{ fontFamily: F_SERIF, fontSize: "1.5rem", lineHeight: 1.1, fontWeight: 400 }}>
                  {p.label}
                </h4>
                <div className="mt-4 text-[10px] uppercase tracking-[0.25em] inline-flex items-center gap-1" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.55)" }}>
                  {p.live ? (<>Establish uplink <ArrowUpRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></>) : "In queue"}
                </div>
              </motion.button>
            ))}
          </div>

          {/* Footer plate */}
          <div className="mt-16 pt-8 flex flex-wrap items-center justify-between gap-4 text-[10px] uppercase tracking-[0.3em]" style={{ borderTop: "1px solid rgba(237,231,218,0.08)", fontFamily: F_MONO, color: "rgba(237,231,218,0.4)" }}>
            <span>Pipfolio · Broker Hub · v2.4</span>
            <span>Investor password · read-only</span>
            <span>TLS 1.3 · AES-256 at rest</span>
          </div>
        </section>
      </main>

      {/* ============ CONNECT DIALOG ============ */}
      <AnimatePresence>
        {showConnect && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(10,9,8,0.85)", backdropFilter: "blur(8px)" }}
            onClick={() => !connecting && setShowConnect(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg p-8"
              style={{ background: OBSIDIAN, border: "1px solid rgba(237,231,218,0.15)" }}
            >
              <Corners color={AMBER + "aa"} />
              <button
                onClick={() => setShowConnect(false)}
                className="absolute top-4 right-4 opacity-50 hover:opacity-100 transition-opacity"
                style={{ color: IVORY }}
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-[10px] uppercase tracking-[0.35em] mb-3" style={{ fontFamily: F_MONO, color: AMBER }}>
                § Handshake Protocol
              </div>
              <h3 style={{ fontFamily: F_SERIF, fontSize: "2rem", lineHeight: 1, fontWeight: 400 }}>
                Connect{" "}
                <em style={{ color: AMBER, fontStyle: "italic", fontWeight: 300 }}>
                  {PLATFORMS.find((p) => p.id === selectedPlatform)?.label}
                </em>
              </h3>
              <p className="text-xs mt-3 leading-relaxed" style={{ color: "rgba(237,231,218,0.6)" }}>
                Use your <b style={{ color: IVORY }}>investor (read-only) password</b>. We can watch every fill and modification — but we can never place a trade on your behalf.
              </p>

              <div className="mt-6 space-y-3">
                <Field icon={<Wallet className="w-4 h-4" />} label="Broker" placeholder="Exness" value={form.broker_name} onChange={(v) => setForm({ ...form, broker_name: v })} />
                <Field icon={<Server className="w-4 h-4" />} label="Server" placeholder="Exness-MT5Real12" value={form.server} onChange={(v) => setForm({ ...form, server: v })} required />
                <Field icon={<Hash className="w-4 h-4" />} label="Account #" placeholder="12345678" value={form.login} onChange={(v) => setForm({ ...form, login: v })} required />
                <Field icon={<Lock className="w-4 h-4" />} label="Investor Password" placeholder="••••••••" value={form.password} onChange={(v) => setForm({ ...form, password: v })} type="password" required />
              </div>

              <div className="mt-5 p-3 text-[10px] leading-relaxed uppercase tracking-[0.2em]" style={{ background: "rgba(245,165,36,0.05)", border: "1px solid rgba(245,165,36,0.20)", color: "rgba(237,231,218,0.65)", fontFamily: F_MONO }}>
                ◈ TLS 1.3 · Credentials held at MetaApi gateway · Deploy takes 1–2 minutes
              </div>

              <button
                onClick={handleConnect}
                disabled={connecting}
                className="mt-6 w-full py-3.5 inline-flex items-center justify-center gap-2 text-sm uppercase tracking-[0.25em] disabled:opacity-50 transition-all"
                style={{ fontFamily: F_MONO, background: AMBER, color: OBSIDIAN, fontWeight: 600 }}
              >
                {connecting ? (<><Loader2 className="w-4 h-4 animate-spin" /> Handshaking…</>) : (<>Establish Uplink <ArrowUpRight className="w-4 h-4" /></>)}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const SectionHeading = ({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) => (
  <div className="flex items-end justify-between gap-6 flex-wrap">
    <div>
      <div className="text-[10px] uppercase tracking-[0.35em] mb-2" style={{ fontFamily: F_MONO, color: AMBER }}>{eyebrow}</div>
      <h2 style={{ fontFamily: F_SERIF, fontSize: "clamp(1.75rem, 3.5vw, 2.75rem)", fontWeight: 400, lineHeight: 1, letterSpacing: "-0.01em" }}>{title}</h2>
    </div>
    {subtitle && (
      <div className="text-[11px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>
        {subtitle}
      </div>
    )}
  </div>
);

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="text-[9px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>{label}</div>
    <div className="text-sm" style={{ fontFamily: F_MONO, color: IVORY }}>{value}</div>
  </div>
);

const Micro = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="text-[9px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.45)" }}>{label}</div>
    <div className="text-sm mt-0.5" style={{ fontFamily: F_MONO, color: IVORY }}>{value}</div>
  </div>
);

const ActionBtn = ({
  children,
  onClick,
  disabled,
  primary,
  danger,
  className = "",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
  className?: string;
}) => {
  const styles: React.CSSProperties = primary
    ? { background: AMBER, color: OBSIDIAN, border: "1px solid " + AMBER, fontWeight: 600 }
    : danger
      ? { background: "transparent", color: "#F87171", border: "1px solid rgba(248,113,113,0.35)" }
      : { background: "transparent", color: IVORY, border: "1px solid rgba(237,231,218,0.20)" };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[10px] uppercase tracking-[0.2em] disabled:opacity-40 transition-all hover:brightness-110 ${className}`}
      style={{ ...styles, fontFamily: F_MONO }}
    >
      {children}
    </button>
  );
};

const Field = ({
  icon,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) => (
  <label className="block">
    <div className="text-[10px] uppercase tracking-[0.3em] mb-1.5 flex items-center gap-2" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.55)" }}>
      {label} {required && <span style={{ color: AMBER }}>*</span>}
    </div>
    <div
      className="flex items-center gap-2 px-3 py-2.5 transition-colors focus-within:border-[rgba(245,165,36,0.6)]"
      style={{ background: "rgba(237,231,218,0.03)", border: "1px solid rgba(237,231,218,0.12)" }}
    >
      <span style={{ color: "rgba(237,231,218,0.5)" }}>{icon}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full bg-transparent outline-none text-sm"
        style={{ color: IVORY, fontFamily: F_MONO, letterSpacing: "0.02em" }}
      />
    </div>
  </label>
);

const BrokerHub = () => (
  <SidebarStateProvider>
    <BrokerHubContent />
  </SidebarStateProvider>
);

export default BrokerHub;
