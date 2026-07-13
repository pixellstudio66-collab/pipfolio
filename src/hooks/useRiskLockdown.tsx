import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

const KEY = "pf_risk_lockdown";
const UNTIL = "pf_risk_lockdown_until";
const EVT = "pf_risk_lockdown_changed";

const readState = () => {
  if (typeof window === "undefined") return { locked: false, until: null as number | null };
  const flag = localStorage.getItem(KEY) === "1";
  const untilRaw = localStorage.getItem(UNTIL);
  const until = untilRaw ? Number(untilRaw) : null;
  if (flag && until && Date.now() > until) {
    localStorage.removeItem(KEY);
    localStorage.removeItem(UNTIL);
    return { locked: false, until: null };
  }
  return { locked: flag, until };
};

export const useRiskLockdown = () => {
  const [state, setState] = useState(readState);

  useEffect(() => {
    const sync = () => setState(readState());
    window.addEventListener("storage", sync);
    window.addEventListener(EVT, sync);
    const iv = window.setInterval(sync, 30_000);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVT, sync);
      window.clearInterval(iv);
    };
  }, []);

  const enable = useCallback((hours = 24) => {
    localStorage.setItem(KEY, "1");
    localStorage.setItem(UNTIL, String(Date.now() + hours * 3_600_000));
    window.dispatchEvent(new Event(EVT));
    setState(readState());
    toast.success(`Risk Lockdown enabled for ${hours}h. New trade entries are blocked.`);
  }, []);

  const release = useCallback(() => {
    localStorage.removeItem(KEY);
    localStorage.removeItem(UNTIL);
    window.dispatchEvent(new Event(EVT));
    setState({ locked: false, until: null });
    toast.info("Risk Lockdown released.");
  }, []);

  const guard = useCallback((action: () => void) => {
    if (state.locked) {
      toast.error("🔒 Risk Lockdown Mode is active. Take a break, review your plan, then release lockdown to trade.");
      return false;
    }
    action();
    return true;
  }, [state.locked]);

  const remaining = state.until ? Math.max(0, state.until - Date.now()) : 0;
  const remainingLabel = remaining
    ? `${Math.floor(remaining / 3_600_000)}h ${Math.floor((remaining % 3_600_000) / 60_000)}m`
    : "";

  return { locked: state.locked, until: state.until, remainingLabel, enable, release, guard };
};
