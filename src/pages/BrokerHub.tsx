import { useEffect, useState } from "react";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { motion, AnimatePresence } from "framer-motion";
import {
  Link2,
  Plus,
  RefreshCw,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Lock,
  Server,
  Hash,
  Wallet,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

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
  { id: "mt5", label: "MetaTrader 5", live: true },
  { id: "mt4", label: "MetaTrader 4", live: true },
  { id: "ctrader", label: "cTrader", live: false },
  { id: "dxtrade", label: "DXTrade", live: false },
  { id: "binance", label: "Binance", live: false },
  { id: "bybit", label: "Bybit", live: false },
  { id: "okx", label: "OKX", live: false },
  { id: "ibkr", label: "Interactive Brokers", live: false },
];

const statusColor = (s: string | null) => {
  const v = (s || "").toLowerCase();
  if (v === "connected") return "text-emerald-400 bg-emerald-500/10 border-emerald-500/30";
  if (v.includes("deploy")) return "text-amber-400 bg-amber-500/10 border-amber-500/30";
  if (v.includes("disconnect") || v.includes("fail") || v.includes("error"))
    return "text-red-400 bg-red-500/10 border-red-500/30";
  return "text-white/60 bg-white/5 border-white/10";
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

  const [form, setForm] = useState({
    broker_name: "",
    server: "",
    login: "",
    password: "",
    platform: "mt5",
  });
  const [connecting, setConnecting] = useState(false);

  const loadAccounts = async () => {
    const { data, error } = await supabase
      .from("broker_accounts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Failed to load accounts");
    } else {
      setAccounts((data || []) as BrokerAccount[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  // Auto-refresh account info every 20s and auto-sync trades every 30s
  useEffect(() => {
    if (accounts.length === 0) return;
    const infoInterval = setInterval(() => {
      accounts
        .filter((a) => a.metaapi_account_id && a.connection_status !== "disconnected")
        .forEach((a) => refreshInfo(a.id, true));
    }, 20000);
    const tradeInterval = setInterval(() => {
      accounts
        .filter(
          (a) =>
            a.metaapi_account_id &&
            (a.connection_status === "connected" ||
              (a.connection_status || "").toLowerCase() === "connected"),
        )
        .forEach((a) => syncTrades(a.id, true));
    }, 30000);
    return () => {
      clearInterval(infoInterval);
      clearInterval(tradeInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts.map((a) => a.id).join(",")]);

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

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300">
        <DashboardHeader />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between flex-wrap gap-3"
          >
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white/95">Broker Hub</h1>
              <p className="text-sm text-white/55">
                Auto-sync your real trading accounts. No manual entry.
              </p>
            </div>
            <button
              onClick={() => openConnect("mt5")}
              className="pf-glass-card px-4 py-2 text-sm font-medium text-white/95 hover:text-white transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Connect Trading Account
            </button>
          </motion.div>

          {/* Connected accounts */}
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 animate-spin text-white/50" />
            </div>
          ) : accounts.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-sm uppercase tracking-widest text-white/50">Connected Accounts</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {accounts.map((a) => (
                  <motion.div
                    key={a.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="pf-glass-card p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                            style={{
                              background:
                                "linear-gradient(135deg, rgba(139,92,246,0.25), rgba(109,40,255,0.06))",
                            }}
                          >
                            <Link2 className="w-5 h-5 text-[#A78BFA]" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-white/95 truncate">
                              {a.broker_name || a.server_name}
                            </h3>
                            <p className="text-xs text-white/50 truncate">
                              {a.platform.toUpperCase()} · #{a.login_id} · {a.server_name}
                            </p>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] uppercase tracking-widest px-2 py-1 rounded-md border ${statusColor(a.connection_status)}`}
                      >
                        {a.connection_status || "unknown"}
                      </span>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: "Balance", value: a.balance },
                        { label: "Equity", value: a.equity },
                        { label: "Margin", value: a.margin },
                        { label: "Free", value: a.free_margin },
                      ].map((m) => (
                        <div key={m.label} className="rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2">
                          <div className="text-[10px] uppercase tracking-widest text-white/45">{m.label}</div>
                          <div className="text-sm font-semibold text-white/90 truncate">
                            {m.value != null ? m.value.toFixed(2) : "—"}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-xs text-white/50">
                      <span>Open positions: {a.open_positions_count ?? 0}</span>
                      <span>
                        {a.last_sync_at
                          ? `Synced ${new Date(a.last_sync_at).toLocaleString()}`
                          : "Not synced yet"}
                      </span>
                    </div>

                    {a.last_error && (
                      <div className="text-xs text-red-400/90 bg-red-500/5 border border-red-500/20 rounded-md p-2 flex items-start gap-2">
                        <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span className="truncate">{a.last_error}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => refreshInfo(a.id)}
                        disabled={busy === a.id}
                        className="text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/85 inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Refresh
                      </button>
                      <button
                        onClick={() => syncTrades(a.id)}
                        disabled={busy === a.id || a.connection_status !== "connected"}
                        className="text-xs px-3 py-1.5 rounded-lg border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 text-white inline-flex items-center gap-1.5 disabled:opacity-40"
                      >
                        {busy === a.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        Sync trades now
                      </button>
                      <button
                        onClick={() => disconnect(a.id)}
                        disabled={busy === a.id}
                        className="ml-auto text-xs px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-300 inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Disconnect
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Platform picker */}
          <div className="space-y-3">
            <h2 className="text-sm uppercase tracking-widest text-white/50">Available Brokers</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {PLATFORMS.map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  whileHover={{ y: -3 }}
                  onClick={() => openConnect(p.id)}
                  className="pf-glass-card p-5 cursor-pointer"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
                    style={{
                      background:
                        "linear-gradient(135deg, rgba(139,92,246,0.20), rgba(109,40,255,0.06))",
                    }}
                  >
                    <Link2 className="w-5 h-5 text-[#A78BFA]" />
                  </div>
                  <h3 className="font-semibold text-white/95">{p.label}</h3>
                  <p className="text-xs text-white/50 mt-1">
                    {p.live ? "Live auto-sync via MetaApi" : "Coming soon"}
                  </p>
                  <div
                    className={`text-[10px] mt-3 uppercase tracking-widest ${
                      p.live ? "text-emerald-400/80" : "text-amber-400/70"
                    }`}
                  >
                    {p.live ? "Available" : "Coming soon"}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Connect dialog */}
      <AnimatePresence>
        {showConnect && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => !connecting && setShowConnect(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="pf-glass-card w-full max-w-md p-6 space-y-4 relative"
            >
              <button
                onClick={() => setShowConnect(false)}
                className="absolute top-3 right-3 text-white/40 hover:text-white/80"
              >
                <X className="w-4 h-4" />
              </button>
              <div>
                <h3 className="text-xl font-semibold text-white/95">
                  Connect {PLATFORMS.find((p) => p.id === selectedPlatform)?.label}
                </h3>
                <p className="text-xs text-white/55 mt-1">
                  Use your <b>investor (read-only) password</b>. We never trade on your behalf.
                </p>
              </div>

              <div className="space-y-3">
                <Field
                  icon={<Wallet className="w-4 h-4" />}
                  label="Broker name (optional)"
                  placeholder="Exness"
                  value={form.broker_name}
                  onChange={(v) => setForm({ ...form, broker_name: v })}
                />
                <Field
                  icon={<Server className="w-4 h-4" />}
                  label="Server"
                  placeholder="Exness-MT5Real12"
                  value={form.server}
                  onChange={(v) => setForm({ ...form, server: v })}
                  required
                />
                <Field
                  icon={<Hash className="w-4 h-4" />}
                  label="Account number"
                  placeholder="12345678"
                  value={form.login}
                  onChange={(v) => setForm({ ...form, login: v })}
                  required
                />
                <Field
                  icon={<Lock className="w-4 h-4" />}
                  label="Investor password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(v) => setForm({ ...form, password: v })}
                  type="password"
                  required
                />
              </div>

              <div className="text-[11px] text-white/45 bg-white/[0.03] border border-white/5 rounded-md p-2.5">
                🔒 Credentials are transmitted over TLS and stored encrypted at the MetaApi
                broker gateway. Deployment can take 1–2 minutes.
              </div>

              <button
                onClick={handleConnect}
                disabled={connecting}
                className="w-full py-2.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {connecting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Connecting…
                  </>
                ) : (
                  <>Connect Account</>
                )}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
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
    <div className="text-[11px] uppercase tracking-widest text-white/55 mb-1">
      {label} {required && <span className="text-red-400/80">*</span>}
    </div>
    <div className="flex items-center gap-2 bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 focus-within:border-[#8B5CF6]/60 transition-colors">
      <span className="text-white/40">{icon}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full bg-transparent outline-none text-sm text-white placeholder:text-white/30"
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
