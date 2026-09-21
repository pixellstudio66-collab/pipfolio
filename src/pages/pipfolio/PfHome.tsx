import { useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { CreditCard, TrendingUp, Gauge, Target, ChevronDown, Users, CalendarCheck } from "lucide-react";
import { PfLayout } from "@/components/pipfolio/PfLayout";
import {
  PF_COLORS, PfCard, PfLabel, PfPills, PfStatCard, PfTooltip,
} from "@/components/pipfolio/PfKit";
import { account, balanceSeries, currencyVolume, money, openPositions } from "@/data/pipfolioMock";

const RANGES = ["Daily", "Weekly", "Monthly"] as const;
const VIEWS = ["Line Chart", "Bar Chart"] as const;

export function PfHomeBody() {
  const [view, setView] = useState<(typeof VIEWS)[number]>("Line Chart");
  const [range, setRange] = useState<(typeof RANGES)[number]>("Daily");
  const [volRange, setVolRange] = useState<"Weekly" | "Monthly">("Weekly");

  const step = range === "Daily" ? 1 : range === "Weekly" ? 3 : 6;
  const data = balanceSeries.filter((_, i) => i % step === 0);
  const volume = volRange === "Weekly" ? currencyVolume : currencyVolume.map((c) => ({ ...c, value: Math.round(c.value * 3.4) }));

  return (
    <div className="pf-scope text-[#F5F5F5]">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PfStatCard icon={<CreditCard className="h-4 w-4" />} label="Account Balance" value={money(account.balance)} delta={account.balanceDelta} />
        <PfStatCard icon={<TrendingUp className="h-4 w-4" />} label="Today's P&L" value={`+${money(account.todayPnl)}`} valueColor={PF_COLORS.green} delta={account.todayPct} />
        <PfStatCard icon={<Gauge className="h-4 w-4" />} label="Drawdown Used" value={`${account.drawdownUsedPct}%`} delta={account.drawdownDelta} subtext={`${money(account.drawdownUsed, 0)} of ${money(account.drawdownLimit, 0)}`} />
        <PfStatCard icon={<Target className="h-4 w-4" />} label="Profit Target" value={`${account.profitTargetPct}%`} delta={account.profitDelta} subtext={`${money(account.profitCurrent, 0)} of ${money(account.profitTarget, 0)}`} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <PfCard>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Account Overview</h2>
              <div className="flex items-center gap-2">
                <PfPills options={VIEWS} value={view} onChange={setView} />
                <button
                  onClick={() => setRange(RANGES[(RANGES.indexOf(range) + 1) % RANGES.length])}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.06] px-3 py-1.5 text-xs text-[#9CA3AF] hover:text-[#F5F5F5]"
                >
                  {range} <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mb-5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ["Account Balance", money(account.balance)],
                ["Equity", money(account.equity)],
                ["Average Win", money(account.avgWin)],
                ["Average Loss", money(account.avgLoss)],
                ["Win Ratio", `${account.winRatio}%`],
                ["Profit Factor", `${account.profitFactor}`],
              ].map(([l, v]) => (
                <div key={l}>
                  <PfLabel>{l}</PfLabel>
                  <p className="mt-1 text-sm font-bold tabular-nums">{v}</p>
                </div>
              ))}
            </div>

            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                {view === "Line Chart" ? (
                  <AreaChart data={data}>
                    <defs>
                      <linearGradient id="pfGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={PF_COLORS.green} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={PF_COLORS.green} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis domain={["auto", "auto"]} tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={56} />
                    <Tooltip content={<PfTooltip />} />
                    <Area type="monotone" dataKey="balance" name="Balance" stroke={PF_COLORS.green} strokeWidth={2} fill="url(#pfGreen)" />
                  </AreaChart>
                ) : (
                  <BarChart data={data}>
                    <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis domain={["auto", "auto"]} tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={56} />
                    <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<PfTooltip />} />
                    <Bar dataKey="balance" name="Balance" fill={PF_COLORS.green} radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </PfCard>

          <PfCard>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Currency Volume</h2>
              <button
                onClick={() => setVolRange(volRange === "Weekly" ? "Monthly" : "Weekly")}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.06] px-3 py-1.5 text-xs text-[#9CA3AF] hover:text-[#F5F5F5]"
              >
                {volRange} <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volume}>
                  <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                  <XAxis dataKey="symbol" tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={48} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<PfTooltip />} />
                  <Bar dataKey="value" name="Volume" radius={[6, 6, 0, 0]}>
                    {volume.map((v, i) => (
                      <Cell key={i} fill={(v as any).highlight ? PF_COLORS.green : "rgba(255,255,255,0.07)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </PfCard>
        </div>

        <div className="space-y-4">
          <PfCard>
            <h2 className="mb-4 text-lg font-semibold">Accounts</h2>
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#8B5CF6]/20 text-lg">🧑‍🚀</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{account.id}</p>
                <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">{account.plan}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium text-[#9CA3AF]">1 STEP</span>
              <span
                className="rounded-full px-2.5 py-1 text-[10px] font-semibold"
                style={{ background: "rgba(249,115,22,0.12)", color: PF_COLORS.orange }}
              >
                ● {account.status}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <Users className="mb-2 h-4 w-4 text-[#6B7280]" />
                <p className="text-lg font-bold tabular-nums">{account.trades}</p>
                <p className="text-[10px] uppercase tracking-wider text-[#6B7280]">No. of trades</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <CalendarCheck className="mb-2 h-4 w-4 text-[#6B7280]" />
                <p className="text-lg font-bold tabular-nums">{account.daysTraded}</p>
                <p className="text-[10px] uppercase tracking-wider text-[#6B7280]">Days traded</p>
              </div>
            </div>
            <p className="mt-4 text-[11px] text-[#6B7280]">Created at</p>
            <p className="text-sm font-medium">{account.createdAt}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="rounded-xl border border-white/[0.1] py-2 text-xs font-medium text-[#F5F5F5] hover:bg-white/[0.05]">
                Credentials
              </button>
              <button style={{ background: "#00D964", color: "#0A0A0B" }} className="rounded-xl py-2 text-xs font-semibold hover:opacity-90">
                Dashboard
              </button>
            </div>
          </PfCard>

          <PfCard>
            <h2 className="mb-4 text-lg font-semibold">Open Positions</h2>
            <div className="space-y-2">
              {openPositions.map((p) => (
                <div key={p.pair} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.03]">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[10px] font-bold"
                    style={{ background: `${p.tint}22`, color: p.tint }}
                  >
                    {p.pair.slice(0, 3)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.pair}</p>
                    <p className="text-[11px] text-[#6B7280]">{p.side} {p.lots} lots</p>
                  </div>
                  <span
                    className="text-sm font-semibold tabular-nums"
                    style={{ color: p.pnl >= 0 ? PF_COLORS.green : PF_COLORS.red }}
                  >
                    {p.pnl >= 0 ? "+" : ""}{money(p.pnl)}
                  </span>
                </div>
              ))}
            </div>
          </PfCard>

          <PfCard className="relative overflow-hidden">
            <div
              className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 rounded-full blur-2xl"
              style={{ background: "rgba(0,217,100,0.25)" }}
            />
            <h3 className="relative text-xl font-bold leading-snug">Unlock your exclusive access today!</h3>
            <p className="relative mt-2 text-xs text-[#9CA3AF]">
              Start now to access premium Pipfolio features and take control of your funded journey.
            </p>
            <button style={{ background: "#00D964", color: "#0A0A0B" }} className="relative mt-4 rounded-xl px-4 py-2 text-xs font-semibold hover:opacity-90">
              Buy Challenge
            </button>
          </PfCard>
        </div>
      </div>
    </div>
  );
}

export default function PfHome() {
  return (
    <PfLayout>
      <PfHomeBody />
    </PfLayout>
  );
}
