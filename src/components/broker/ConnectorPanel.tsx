import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Terminal,
  Plus,
  Copy,
  RefreshCw,
  Trash2,
  X,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const F_MONO = "'JetBrains Mono', ui-monospace, monospace";
const F_SERIF = "'Fraunces', ui-serif, Georgia, serif";
const AMBER = "#F5A524";
const IVORY = "#EDE7DA";
const OBSIDIAN = "#0A0908";

interface Connector {
  id: string;
  name: string;
  status: string;
  token_prefix: string;
  machine_id: string | null;
  connector_version: string | null;
  last_heartbeat_at: string | null;
  last_error: string | null;
  broker_account_id: string | null;
  is_active: boolean;
  created_at: string;
}

interface SyncJob {
  id: string;
  job_kind: string;
  status: string;
  deals_received: number;
  trades_created: number;
  trades_updated: number;
  error_message: string | null;
  created_at: string;
  finished_at: string | null;
}

const statusColor = (s: string) => {
  if (s === "online") return "#3FD9A4";
  if (s === "degraded" || s === "pending") return AMBER;
  if (s === "error" || s === "revoked") return "#F87171";
  return "#71717A";
};

const heartbeatLabel = (iso: string | null) => {
  if (!iso) return "never";
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
};

export const ConnectorPanel = () => {
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [jobs, setJobs] = useState<SyncJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [issuedToken, setIssuedToken] = useState<string | null>(null);

  const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/mt5-connector`;

  const load = async () => {
    const [{ data: c }, { data: j }] = await Promise.all([
      supabase.from("broker_connectors").select("*").order("created_at", { ascending: false }),
      supabase.from("broker_sync_jobs").select("*").order("created_at", { ascending: false }).limit(8),
    ]);
    setConnectors((c || []) as Connector[]);
    setJobs((j || []) as SyncJob[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("mt5-connector", { body });
    if (error) throw error;
    if ((data as any)?.error) throw new Error((data as any).error);
    return data as any;
  };

  const register = async () => {
    setBusy(true);
    try {
      const res = await call({ action: "register", name: "MT5 Connector" });
      setIssuedToken(res.token);
      await load();
    } catch (e: any) {
      toast.error(e?.message || "Failed to register connector");
    } finally {
      setBusy(false);
    }
  };

  const rotate = async (id: string) => {
    setBusy(true);
    try {
      const res = await call({ action: "rotate_token", connector_id: id });
      setIssuedToken(res.token);
      await load();
    } catch (e: any) {
      toast.error(e?.message || "Failed to rotate token");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string) => {
    if (!confirm("Revoke this connector? The machine will stop syncing immediately.")) return;
    setBusy(true);
    try {
      await call({ action: "revoke", connector_id: id });
      toast.success("Connector revoked");
      await load();
    } catch (e: any) {
      toast.error(e?.message || "Failed to revoke");
    } finally {
      setBusy(false);
    }
  };

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  return (
    <div className="mt-8 space-y-8">
      {/* Intro */}
      <div
        className="relative p-6"
        style={{
          background: "linear-gradient(180deg, rgba(237,231,218,0.03), rgba(237,231,218,0.005))",
          border: "1px solid rgba(237,231,218,0.10)",
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em]" style={{ fontFamily: F_MONO, color: AMBER }}>
              <Terminal className="w-3.5 h-3.5" /> Self-Hosted Bridge
            </div>
            <h3 className="mt-3 text-2xl" style={{ fontFamily: F_SERIF, fontWeight: 400 }}>
              Run the connector on your own machine.
            </h3>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: "rgba(237,231,218,0.62)" }}>
              A Python service talks to your local MetaTrader 5 terminal with the official
              MetaTrader5 package, using your <strong>investor password</strong> — read-only by
              design. Deals, orders, positions and equity stream straight into your journal.
              Credentials never leave your machine.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-[10px] uppercase tracking-[0.2em]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.5)" }}>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" style={{ color: "#3FD9A4" }} /> Read-only</span>
              <span>◇ Full history</span>
              <span>◇ Trade reconstruction</span>
              <span>◇ Sync health</span>
            </div>
          </div>
          <button
            onClick={register}
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-3 text-xs uppercase tracking-[0.2em] disabled:opacity-50"
            style={{ fontFamily: F_MONO, background: AMBER, color: OBSIDIAN, fontWeight: 600 }}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" strokeWidth={2.5} />}
            Register Connector
          </button>
        </div>
      </div>

      {/* Connectors */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-5 h-5 animate-spin" style={{ color: AMBER }} />
        </div>
      ) : connectors.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {connectors.map((c) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative p-5"
              style={{ background: "rgba(237,231,218,0.02)", border: "1px solid rgba(237,231,218,0.10)" }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor(c.status) }} />
                    <span className="text-[10px] uppercase tracking-[0.25em]" style={{ fontFamily: F_MONO, color: statusColor(c.status) }}>
                      {c.status}
                    </span>
                  </div>
                  <div className="mt-2 text-lg" style={{ fontFamily: F_SERIF }}>{c.name}</div>
                  <div className="mt-1 text-[11px]" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.45)" }}>
                    {c.token_prefix}… · v{c.connector_version || "—"} · heartbeat {heartbeatLabel(c.last_heartbeat_at)}
                  </div>
                  {c.last_error && (
                    <div className="mt-2 flex items-start gap-1.5 text-[11px]" style={{ color: "#F87171", fontFamily: F_MONO }}>
                      <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {c.last_error}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => rotate(c.id)}
                    disabled={busy}
                    title="Rotate token"
                    className="p-2 border transition-colors hover:bg-white/5 disabled:opacity-40"
                    style={{ borderColor: "rgba(237,231,218,0.18)" }}
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => revoke(c.id)}
                    disabled={busy || !c.is_active}
                    title="Revoke"
                    className="p-2 border transition-colors hover:bg-red-500/10 disabled:opacity-40"
                    style={{ borderColor: "rgba(248,113,113,0.3)", color: "#F87171" }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div
          className="p-8 text-center text-sm"
          style={{ border: "1px dashed rgba(237,231,218,0.15)", color: "rgba(237,231,218,0.5)" }}
        >
          No connectors registered yet.
        </div>
      )}

      {/* Sync health */}
      <div>
        <div className="text-[10px] uppercase tracking-[0.3em] mb-3" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.45)" }}>
          Sync Health · last {jobs.length || 0} runs
        </div>
        <div style={{ border: "1px solid rgba(237,231,218,0.10)" }}>
          {jobs.length === 0 ? (
            <div className="p-6 text-sm" style={{ color: "rgba(237,231,218,0.45)" }}>
              No sync runs recorded yet.
            </div>
          ) : (
            jobs.map((j) => (
              <div
                key={j.id}
                className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 text-[11px]"
                style={{ fontFamily: F_MONO, borderBottom: "1px solid rgba(237,231,218,0.06)" }}
              >
                <span className="inline-flex items-center gap-1.5" style={{ color: j.status === "success" ? "#3FD9A4" : j.status === "failed" ? "#F87171" : AMBER }}>
                  {j.status === "success" ? <CheckCircle2 className="w-3.5 h-3.5" /> : j.status === "failed" ? <AlertTriangle className="w-3.5 h-3.5" /> : <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {j.status.toUpperCase()}
                </span>
                <span style={{ color: "rgba(237,231,218,0.5)" }}>{j.job_kind}</span>
                <span style={{ color: "rgba(237,231,218,0.7)" }}>{j.deals_received} deals</span>
                <span style={{ color: "rgba(237,231,218,0.7)" }}>+{j.trades_created} new / {j.trades_updated} upd</span>
                <span className="ml-auto" style={{ color: "rgba(237,231,218,0.35)" }}>
                  {new Date(j.created_at).toLocaleString()}
                </span>
                {j.error_message && (
                  <span className="w-full" style={{ color: "#F87171" }}>{j.error_message}</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Token reveal */}
      <AnimatePresence>
        {issuedToken && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            style={{ background: "rgba(10,9,8,0.85)", backdropFilter: "blur(6px)" }}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="relative w-full max-w-2xl p-7 max-h-[90vh] overflow-y-auto"
              style={{ background: OBSIDIAN, border: `1px solid ${AMBER}`, color: IVORY }}
            >
              <button onClick={() => setIssuedToken(null)} className="absolute top-4 right-4 p-1 opacity-60 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
              <div className="text-[10px] uppercase tracking-[0.3em]" style={{ fontFamily: F_MONO, color: AMBER }}>
                One-time token
              </div>
              <h3 className="mt-2 text-2xl" style={{ fontFamily: F_SERIF }}>Copy this now.</h3>
              <p className="mt-2 text-sm" style={{ color: "rgba(237,231,218,0.6)" }}>
                It is stored hashed and cannot be shown again. Rotate if you lose it.
              </p>

              <div className="mt-5 space-y-3">
                {[
                  { label: "Connector token", value: issuedToken },
                  { label: "API URL", value: apiUrl },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="text-[10px] uppercase tracking-[0.25em] mb-1" style={{ fontFamily: F_MONO, color: "rgba(237,231,218,0.45)" }}>
                      {row.label}
                    </div>
                    <div className="flex items-center gap-2">
                      <code
                        className="flex-1 px-3 py-2 text-[11px] break-all"
                        style={{ fontFamily: F_MONO, background: "rgba(237,231,218,0.05)", border: "1px solid rgba(237,231,218,0.12)" }}
                      >
                        {row.value}
                      </code>
                      <button
                        onClick={() => copy(row.value, row.label)}
                        className="p-2 border"
                        style={{ borderColor: "rgba(237,231,218,0.2)" }}
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-5" style={{ borderTop: "1px dashed rgba(237,231,218,0.15)" }}>
                <div className="text-[10px] uppercase tracking-[0.25em] mb-3" style={{ fontFamily: F_MONO, color: AMBER }}>
                  Setup on your MT5 machine
                </div>
                <pre
                  className="p-4 text-[11px] leading-relaxed overflow-x-auto"
                  style={{ fontFamily: F_MONO, background: "rgba(237,231,218,0.04)", color: "rgba(237,231,218,0.8)" }}
                >{`cd mt5-connector
pip install -r requirements.txt
copy .env.example .env

# in .env set:
PIPFOLIO_CONNECTOR_TOKEN=${issuedToken}
MT5_LOGIN=<your login>
MT5_PASSWORD=<INVESTOR password>
MT5_SERVER=<Broker-Server>

python connector.py`}</pre>
                <p className="mt-3 text-[11px]" style={{ color: "rgba(237,231,218,0.5)" }}>
                  Use the investor (read-only) password — the connector cannot place trades.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ConnectorPanel;
