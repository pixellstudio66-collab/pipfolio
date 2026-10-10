import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";

export interface DailyPlan {
  bias: "bullish" | "bearish" | "neutral";
  session: "asia" | "london" | "ny" | "other";
  news: "unchecked" | "clear" | "high";
  focus: string;
  checks: string[];
}
const initial: DailyPlan = { bias: "neutral", session: "london", news: "unchecked", focus: "", checks: [] };
const EVENT = "pipfolio-daily-plan";
export const localDay = () => new Date().toLocaleDateString("en-CA");
export function useDailyPlan() {
  const { user } = useAuth();
  const key = `pipfolio-plan:${user?.id ?? "guest"}:${localDay()}`;
  const read = useCallback((): DailyPlan => {
    try { const raw = localStorage.getItem(key); return raw ? { ...initial, ...JSON.parse(raw) } : initial; }
    catch { return initial; }
  }, [key]);
  const [plan, setPlan] = useState<DailyPlan>(read);
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {
    const sync = () => setPlan(read());
    sync(); window.addEventListener(EVENT, sync); window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, [read]);
  const update = (patch: Partial<DailyPlan>) => {
    const value = { ...read(), ...patch };
    setPlan(value);
    try { localStorage.setItem(key, JSON.stringify(value)); setSaveError(false); window.dispatchEvent(new Event(EVENT)); }
    catch { setSaveError(true); }
  };
  return { plan, update, saveError };
}