import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { Sparkles } from "lucide-react";
import type { MCInput, MCResult } from "@/workers/monteCarlo.worker";
import { calculateAdvancedMetrics } from "@/utils/advancedMetrics";
import { useTrades } from "@/hooks/useTrades";
import { useRiskSettings } from "@/hooks/useRiskSettings";

export const MonteCarloSim = () => {
  const { trades } = useTrades();
  const { settings } = useRiskSettings();
  const stats = useMemo(() => calculateAdvancedMetrics(trades), [trades]);

  const [winRate, setWinRate] = useState<string>(stats.winRate ? (stats.winRate / 100).toFixed(2) : "0.5");
  const [avgWin, setAvgWin] = useState<string>(stats.avgWin ? stats.avgWin.toFixed(0) : "100");
  const [avgLoss, setAvgLoss] = useState<string>(stats.avgLoss ? stats.avgLoss.toFixed(0) : "80");
  const [numTrades, setNumTrades] = useState<string>("100");
  const [runs, setRuns] = useState<string>("1000");
  const [balance, setBalance] = useState<string>(settings?.account_balance?.toString() || "10000");

  const [result, setResult] = useState<MCResult | null>(null);
  const [running, setRunning] = useState(false);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    workerRef.current = new Worker(new URL("../../workers/monteCarlo.worker.ts", import.meta.url), { type: "module" });
    workerRef.current.onmessage = (e: MessageEvent<MCResult>) => {
      setResult(e.data);
      setRunning(false);
    };
    return () => workerRef.current?.terminate();
  }, []);

  const run = () => {
    if (!workerRef.current) return;
    setRunning(true);
    const input: MCInput = {
      winRate: parseFloat(winRate),
      avgWin: parseFloat(avgWin),
      avgLoss: parseFloat(avgLoss),
      trades: parseInt(numTrades),
      runs: parseInt(runs),
      startingBalance: parseFloat(balance),
      ruinThreshold: parseFloat(balance) * 0.5,
    };
    workerRef.current.postMessage(input);
  };

  const chartData = useMemo(() => {
    if (!result) return [];
    return result.p50.map((_, i) => ({
      i,
      p5: result.p5[i],
      p50: result.p50[i],
      p95: result.p95[i],
    }));
  }, [result]);

  return (
    <Card className="p-5 border-white/5 bg-[linear-gradient(135deg,rgba(20,12,45,0.6),rgba(10,10,18,0.75))] backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#C4B5FD]" />
          <h3 className="text-lg font-bold obsidian-gradient-text">Monte Carlo Simulation</h3>
        </div>
        <Button onClick={run} disabled={running} size="sm" className="bg-gradient-to-r from-[#6D28FF] to-[#A855F7] text-white">
          {running ? "Simulating…" : "Run 1000 Sims"}
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-2 mb-4 text-xs">
        <Field label="Win Rate" value={winRate} onChange={setWinRate} />
        <Field label="Avg Win" value={avgWin} onChange={setAvgWin} />
        <Field label="Avg Loss" value={avgLoss} onChange={setAvgLoss} />
        <Field label="# Trades" value={numTrades} onChange={setNumTrades} />
        <Field label="Runs" value={runs} onChange={setRuns} />
        <Field label="Balance" value={balance} onChange={setBalance} />
      </div>

      {result ? (
        <>
          <div className="grid grid-cols-3 gap-2 mb-3 text-center">
            <Stat label="Risk of 50% DD" value={`${result.ruinPct.toFixed(1)}%`} tone={result.ruinPct > 20 ? "bad" : "good"} />
            <Stat label="Median Final" value={`$${result.p50[result.p50.length - 1].toFixed(0)}`} tone="accent" />
            <Stat label="95th Percentile" value={`$${result.p95[result.p95.length - 1].toFixed(0)}`} tone="good" />
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="mc95" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00FF99" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#00FF99" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="i" stroke="rgba(255,255,255,0.4)" fontSize={11} />
                <YAxis stroke="rgba(255,255,255,0.4)" fontSize={11} tickFormatter={v => `$${(v/1000).toFixed(1)}k`} />
                <Tooltip contentStyle={{ background: "rgba(10,10,18,0.95)", border: "1px solid rgba(168,85,247,0.35)", borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="p95" stroke="#00FF99" fill="url(#mc95)" strokeWidth={1} />
                <Area type="monotone" dataKey="p50" stroke="#A855F7" fill="transparent" strokeWidth={2} />
                <Area type="monotone" dataKey="p5" stroke="#FF4D6D" fill="transparent" strokeWidth={1} strokeDasharray="4 4" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground text-center">
            Green = 95th percentile · Purple = median · Red dashed = 5th percentile
          </div>
        </>
      ) : (
        <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">
          Set parameters and run to simulate 1,000 possible equity paths.
        </div>
      )}
    </Card>
  );
};

const Field = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <div>
    <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</Label>
    <Input value={value} onChange={e => onChange(e.target.value)} className="h-8 text-sm" />
  </div>
);

const Stat = ({ label, value, tone }: { label: string; value: string; tone: "good" | "bad" | "accent" }) => (
  <div className="p-3 rounded-lg bg-black/30 border border-white/5">
    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
    <div className={`kpi-num text-lg font-bold mt-0.5 ${tone === "good" ? "text-[#00FF99]" : tone === "bad" ? "text-[#FF4D6D]" : "text-[#C4B5FD]"}`}>{value}</div>
  </div>
);
