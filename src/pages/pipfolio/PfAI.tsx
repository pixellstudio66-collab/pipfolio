import {
  PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer,
} from "recharts";
import {
  Sparkles, TrendingUp, Target, Activity, TrendingDown, ShieldCheck, HeartPulse,
  Lightbulb, LineChart as LineIcon, CheckCircle2, ArrowRight, ArrowDownRight, ArrowUpRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PfLayout } from "@/components/pipfolio/PfLayout";
import { PF_COLORS, PfCard } from "@/components/pipfolio/PfKit";
import { aiScore, money, recentTrades } from "@/data/pipfolioMock";

const ICONS = [TrendingUp, Target, Activity, TrendingDown, ShieldCheck, HeartPulse];
const TIP_ICONS = [Lightbulb, LineIcon, CheckCircle2];

const barColor = (v: number) =>
  v >= 80 ? PF_COLORS.green : v >= 60 ? PF_COLORS.blue : v >= 40 ? PF_COLORS.orange : PF_COLORS.red;

export default function PfAI() {
  const radarData = aiScore.breakdown.map((b) => ({ axis: b.label, value: b.value }));

  return (
    <PfLayout>
      <PfCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#8B5CF6]/20" style={{ color: PF_COLORS.purple }}>
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold">Pipfolio AI</h1>
              <p className="text-sm text-[#9CA3AF]">AI-Powered Performance Rating</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold tabular-nums" style={{ color: PF_COLORS.purple }}>{aiScore.total}</p>
            <p className="text-sm font-medium" style={{ color: PF_COLORS.purple }}>{aiScore.level}</p>
            <p className="text-[11px] text-[#6B7280]">out of 100</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="axis" tick={{ fill: "#9CA3AF", fontSize: 11 }} />
                <Radar dataKey="value" stroke={PF_COLORS.purple} fill={PF_COLORS.purple} fillOpacity={0.4} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div>
            <div className="mb-4 flex items-center gap-2">
              <Target className="h-4 w-4" style={{ color: PF_COLORS.purple }} />
              <h2 className="text-base font-semibold">Score Breakdown</h2>
            </div>
            <div className="space-y-4">
              {aiScore.breakdown.map((b, i) => {
                const Icon = ICONS[i];
                return (
                  <div key={b.label}>
                    <div className="mb-1.5 flex items-center gap-2 text-sm">
                      <Icon className="h-3.5 w-3.5 text-[#9CA3AF]" />
                      <span className="text-[#F5F5F5]">{b.label}</span>
                      <span className="ml-auto font-bold tabular-nums">{b.value}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.05]">
                      <div className="h-2 rounded-full transition-all" style={{ width: `${b.value}%`, background: barColor(b.value) }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: PF_COLORS.purple }} />
            <h3 className="text-sm font-semibold">AI Improvement Tips</h3>
          </div>
          <ul className="space-y-2.5">
            {aiScore.tips.map((t, i) => {
              const Icon = TIP_ICONS[i % TIP_ICONS.length];
              return (
                <li key={t} className="flex items-start gap-2.5 text-sm text-[#9CA3AF]">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: [PF_COLORS.orange, PF_COLORS.blue, PF_COLORS.green][i % 3] }} />
                  {t}
                </li>
              );
            })}
          </ul>
        </div>
      </PfCard>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <PfCard className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Trades</h2>
            <Link to="/pipfolio/performance" className="inline-flex items-center gap-1 text-xs text-[#9CA3AF] hover:text-[#F5F5F5]">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.05]">
            {recentTrades.map((t) => {
              const pos = t.pnl >= 0;
              return (
                <div key={t.symbol} className="flex items-center gap-3 py-3">
                  <span
                    className="grid h-8 w-8 place-items-center rounded-full"
                    style={{ background: pos ? PF_COLORS.greenSoft : PF_COLORS.redSoft, color: pos ? PF_COLORS.green : PF_COLORS.red }}
                  >
                    {pos ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{t.symbol}</p>
                    <p className="text-[11px] text-[#6B7280]">{t.dir}</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums" style={{ color: pos ? PF_COLORS.green : PF_COLORS.red }}>
                    {pos ? "+" : ""}{money(t.pnl)}
                  </span>
                </div>
              );
            })}
          </div>
        </PfCard>

        <PfCard>
          <h2 className="mb-4 text-lg font-semibold">Performance</h2>
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">Best Trade</p>
          <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: PF_COLORS.green }}>+{money(8189.91)}</p>
          <p className="mt-4 text-[11px] uppercase tracking-wider text-[#6B7280]">Worst Trade</p>
          <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: PF_COLORS.red }}>{money(-3926)}</p>
        </PfCard>
      </div>
    </PfLayout>
  );
}
