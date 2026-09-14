import { useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  PolarAngleAxis, PolarGrid, Radar, RadarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ChevronLeft, ChevronRight, Clock, BarChart3, Activity, Scale, TrendingDown, Flame, Target, Timer, Coins } from "lucide-react";
import { PfLayout } from "@/components/pipfolio/PfLayout";
import { PF_COLORS, PfCallout, PfCard, PfMiniStat, PfPills, PfSectionTitle, PfTooltip } from "@/components/pipfolio/PfKit";
import {
  assetClasses, dailyPnl, drawdown, equityCurve, holdTime, money, pnlByDay, pnlDistribution,
  profitDistribution, recentTrades, rolling, streak, symbolPnl, timeOfDay, winLoss,
} from "@/data/pipfolioMock";

const SUBNAV = ["Performance", "Reports", "Advanced Reports", "Day View", "Strategies", "Trade Replay"];
const SCOPES = ["Year", "Month", "Week"] as const;

export default function PfPerformance() {
  const [sub, setSub] = useState("Performance");
  const [scope, setScope] = useState<string>("Month");
  const [monthOffset, setMonthOffset] = useState(0);

  const scoped =
    scope === "Week" ? dailyPnl.slice(0, 7) : scope === "Month" ? dailyPnl : dailyPnl.concat(dailyPnl).slice(0, 52);
  const scopedTotal = scoped.reduce((s, d) => s + d.pnl, 0);
  const monthLabel = new Date(2026, 8 + monthOffset, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
  const netPnl = 43110.28;

  return (
    <PfLayout>
      <div className="mb-5 flex flex-wrap gap-2">
        {SUBNAV.map((s) => (
          <button
            key={s}
            onClick={() => setSub(s)}
            className={`rounded-full px-3.5 py-1.5 text-xs transition-colors ${
              sub === s ? "bg-white/10 font-medium text-[#F5F5F5]" : "text-[#9CA3AF] hover:text-[#F5F5F5]"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 1. P&L */}
        <PfCard>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <PfSectionTitle icon={<BarChart3 className="h-4 w-4" />}>P&L</PfSectionTitle>
            <PfPills options={SCOPES} value={scope} onChange={setScope} />
          </div>
          <div className="mb-3 flex items-center justify-center gap-4">
            <button onClick={() => setMonthOffset((m) => m - 1)} className="text-[#6B7280] hover:text-white"><ChevronLeft className="h-4 w-4" /></button>
            <div className="text-center">
              <p className="text-sm font-medium">{monthLabel}</p>
              <p className="text-xs font-bold tabular-nums" style={{ color: scopedTotal >= 0 ? PF_COLORS.green : PF_COLORS.red }}>
                {money(scopedTotal, 0)}
              </p>
            </div>
            <button onClick={() => setMonthOffset((m) => m + 1)} className="text-[#6B7280] hover:text-white"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoped}>
                <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                <XAxis dataKey="day" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={56} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<PfTooltip />} />
                <Bar dataKey="pnl" name="P&L" radius={[3, 3, 0, 0]}>
                  {scoped.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? PF_COLORS.green : PF_COLORS.red} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </PfCard>

        {/* 2. Win/Loss */}
        <PfCard>
          <PfSectionTitle icon={<Target className="h-4 w-4" />}>Win/Loss</PfSectionTitle>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={winLoss} dataKey="value" innerRadius={62} outerRadius={95} paddingAngle={2} stroke="none">
                  {winLoss.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip content={<PfTooltip prefix="" />} />
                <Legend formatter={(v) => <span className="text-xs text-[#9CA3AF]">{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </PfCard>

        {/* 3. Equity Curve */}
        <PfCard className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <PfSectionTitle icon={<Activity className="h-4 w-4" />}>Equity Curve</PfSectionTitle>
            <span className="rounded-full px-3 py-1 text-sm font-bold tabular-nums" style={{ background: PF_COLORS.greenSoft, color: PF_COLORS.green }}>
              +{money(netPnl)}
            </span>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityCurve}>
                <defs>
                  <linearGradient id="pfEq" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PF_COLORS.green} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={PF_COLORS.green} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                <XAxis dataKey="t" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={64} />
                <Tooltip content={<PfTooltip />} />
                <Area type="monotone" dataKey="equity" name="Equity" stroke={PF_COLORS.green} strokeWidth={2} fill="url(#pfEq)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </PfCard>

        {/* 4. Hold time */}
        <PfCard>
          <PfSectionTitle icon={<Clock className="h-4 w-4" />}>Avg Hold Time: Winners vs Losers</PfSectionTitle>
          <div className="mt-5 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span style={{ color: PF_COLORS.green }}>Winning Trades</span>
                <span className="font-bold tabular-nums" style={{ color: PF_COLORS.green }}>{holdTime.winners} min</span>
              </div>
              <div className="h-2 rounded-full bg-white/[0.05]">
                <div className="h-2 rounded-full" style={{ width: `${(holdTime.winners / holdTime.losers) * 100}%`, background: PF_COLORS.green }} />
              </div>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span style={{ color: PF_COLORS.red }}>Losing Trades</span>
                <span className="font-bold tabular-nums" style={{ color: PF_COLORS.red }}>{holdTime.losers} min</span>
              </div>
              <div className="h-2 rounded-full bg-white/[0.05]">
                <div className="h-2 w-full rounded-full" style={{ background: PF_COLORS.red }} />
              </div>
            </div>
          </div>
          <PfCallout>
            ⚠ You hold losing trades 7.8 hrs longer than winners. Classic "let losers run, cut winners short" pattern.
          </PfCallout>
        </PfCard>

        {/* 5. Distribution histogram */}
        <PfCard>
          <PfSectionTitle icon={<BarChart3 className="h-4 w-4" />}>P&L Distribution</PfSectionTitle>
          <div className="mt-4 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pnlDistribution}>
                <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                <XAxis dataKey="bucket" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} interval={0} angle={-30} height={40} textAnchor="end" />
                <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={32} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<PfTooltip prefix="" />} />
                <Bar dataKey="count" name="Trades" radius={[3, 3, 0, 0]}>
                  {pnlDistribution.map((d, i) => <Cell key={i} fill={d.bucket.startsWith("-") ? PF_COLORS.red : PF_COLORS.green} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </PfCard>

        {/* 6. Rolling */}
        <PfCard className="lg:col-span-2">
          <PfSectionTitle icon={<Activity className="h-4 w-4" />}>Rolling Performance</PfSectionTitle>
          <p className="mt-1 text-xs text-[#6B7280]">20-trade rolling window — tracks current form</p>
          <div className="mt-4 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rolling}>
                <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                <XAxis dataKey="trade" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="l" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={40} unit="%" />
                <YAxis yAxisId="r" orientation="right" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={40} unit="x" />
                <Tooltip content={<PfTooltip prefix="" />} />
                <ReferenceLine yAxisId="l" y={50} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 4" />
                <ReferenceLine yAxisId="r" y={1} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 4" />
                <Line yAxisId="l" type="monotone" dataKey="winRate" name="Win Rate" stroke={PF_COLORS.green} strokeWidth={2} dot={false} />
                <Line yAxisId="r" type="monotone" dataKey="profitFactor" name="Profit Factor" stroke={PF_COLORS.purple} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </PfCard>

        {/* 7. Asset class */}
        <PfCard>
          <PfSectionTitle icon={<Scale className="h-4 w-4" />}>Asset Class Performance</PfSectionTitle>
          <div className="mt-4 h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={assetClasses} layout="vertical">
                <CartesianGrid stroke={PF_COLORS.grid} horizontal={false} />
                <XAxis type="number" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={90} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<PfTooltip />} />
                <Bar dataKey="pnl" name="P&L" radius={[0, 4, 4, 0]}>
                  {assetClasses.map((a, i) => <Cell key={i} fill={a.pnl >= 0 ? PF_COLORS.green : PF_COLORS.red} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 divide-y divide-white/[0.05]">
            {assetClasses.map((a) => (
              <div key={a.name} className="flex items-center justify-between py-2.5 text-sm">
                <span>{a.name}</span>
                <span className="text-[#9CA3AF]">{a.trades} trades · {a.win}% win</span>
              </div>
            ))}
          </div>
        </PfCard>

        {/* 8. Time of day */}
        <PfCard>
          <PfSectionTitle icon={<Timer className="h-4 w-4" />}>Time of Day Performance</PfSectionTitle>
          <div className="mt-4 h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeOfDay}>
                <defs>
                  <linearGradient id="pfBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PF_COLORS.blue} stopOpacity={0.45} />
                    <stop offset="100%" stopColor={PF_COLORS.blue} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                <XAxis dataKey="hour" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={56} />
                <Tooltip content={<PfTooltip />} />
                <Area type="monotone" dataKey="pnl" name="P&L" stroke={PF_COLORS.blue} strokeWidth={2} fill="url(#pfBlue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <PfMiniStat label="#1 Best" value="01:00" sub={money(52747.62)} color={PF_COLORS.green} />
            <PfMiniStat label="#2 Best" value="19:00" sub={money(27233.4)} color={PF_COLORS.green} />
            <PfMiniStat label="#3 Best" value="00:00" sub={money(3560.92)} color={PF_COLORS.green} />
          </div>
        </PfCard>

        {/* 9. Drawdown */}
        <PfCard>
          <PfSectionTitle icon={<TrendingDown className="h-4 w-4" />}>Drawdown Analysis</PfSectionTitle>
          <div className="mt-4 h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={drawdown}>
                <defs>
                  <linearGradient id="pfRed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PF_COLORS.red} stopOpacity={0.05} />
                    <stop offset="100%" stopColor={PF_COLORS.red} stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                <XAxis dataKey="t" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={60} />
                <Tooltip content={<PfTooltip />} />
                <Area type="monotone" dataKey="dd" name="Drawdown" stroke={PF_COLORS.red} strokeWidth={2} fill="url(#pfRed)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <PfMiniStat label="Max Drawdown" value="-$41.6K" color={PF_COLORS.red} />
            <PfMiniStat label="Max DD %" value="-74.0%" color={PF_COLORS.red} />
            <PfMiniStat label="Date" value="Aug 26" />
          </div>
        </PfCard>

        {/* 10. Streak */}
        <PfCard>
          <PfSectionTitle icon={<Flame className="h-4 w-4" />}>Streak Tracking</PfSectionTitle>
          <p className="mt-4 text-[11px] uppercase tracking-wider text-[#6B7280]">Current Streak</p>
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold tabular-nums" style={{ color: streak.current >= 0 ? PF_COLORS.green : PF_COLORS.red }}>
              {Math.abs(streak.current).toFixed(2)}
            </span>
            <span className="text-sm" style={{ color: streak.current >= 0 ? PF_COLORS.green : PF_COLORS.red }}>
              {streak.current >= 0 ? "Winning" : "Losing"} Streak
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <PfMiniStat label="Longest Win" value={String(streak.longestWin)} color={PF_COLORS.green} />
            <PfMiniStat label="Longest Loss" value={String(streak.longestLoss)} color={PF_COLORS.red} />
          </div>
          <p className="mt-4 text-[11px] uppercase tracking-wider text-[#6B7280]">History</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {streak.history.map((h) => {
              const win = h.startsWith("W");
              return (
                <span
                  key={h}
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{ background: win ? PF_COLORS.greenSoft : PF_COLORS.redSoft, color: win ? PF_COLORS.green : PF_COLORS.red }}
                >
                  {h}
                </span>
              );
            })}
          </div>
        </PfCard>

        {/* 11. Profit distribution */}
        <PfCard>
          <div className="flex items-start justify-between">
            <div>
              <PfSectionTitle icon={<Target className="h-4 w-4" />}>Profit Distribution</PfSectionTitle>
              <p className="mt-1 text-xs text-[#6B7280]">Win/loss categorization</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold tabular-nums" style={{ color: PF_COLORS.green }}>+{money(netPnl)}</p>
              <p className="text-[10px] text-[#6B7280]">Net P&L</p>
            </div>
          </div>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={profitDistribution} dataKey="value" innerRadius={58} outerRadius={90} paddingAngle={2} stroke="none">
                  {profitDistribution.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip content={<PfTooltip prefix="" />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <PfMiniStat label="Biggest Win" value={`+${money(8189.91)}`} color={PF_COLORS.green} />
            <PfMiniStat label="Biggest Loss" value={money(-3926)} color={PF_COLORS.red} />
            <PfMiniStat label="Avg Win" value={`+${money(2393.41)}`} color={PF_COLORS.green} />
            <PfMiniStat label="Avg Loss" value={money(-757.04)} color={PF_COLORS.red} />
          </div>
        </PfCard>

        {/* 12. Performance by time */}
        <PfCard>
          <PfSectionTitle icon={<Clock className="h-4 w-4" />}>Performance by Time</PfSectionTitle>
          <p className="mt-1 text-xs text-[#6B7280]">P&L by hour of day</p>
          <div className="mt-4 h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeOfDay}>
                <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                <XAxis dataKey="hour" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={56} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<PfTooltip />} />
                <Bar dataKey="pnl" name="P&L" radius={[3, 3, 0, 0]}>
                  {timeOfDay.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? PF_COLORS.green : PF_COLORS.red} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <PfMiniStat label="Best Hour" value="19:00" sub="+$2,723.34 avg" color={PF_COLORS.green} />
            <PfMiniStat label="Worst Hour" value="20:00" sub="-$747.75 avg" color={PF_COLORS.red} />
            <PfMiniStat label="Most Active" value="23:00" sub="34 trades" color={PF_COLORS.purple} />
          </div>
          <PfCallout tone="orange">
            <p className="font-medium">Consider avoiding trades at 20:00</p>
            <p className="text-xs opacity-80">You have a negative average P&L during this hour.</p>
          </PfCallout>
        </PfCard>

        {/* 13. Symbol performance */}
        <PfCard className="lg:col-span-2">
          <PfSectionTitle icon={<Coins className="h-4 w-4" />}>Symbol Performance</PfSectionTitle>
          <p className="mt-1 text-xs text-[#6B7280]">P&L breakdown by symbol</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <PfMiniStat label="Best" value="WTIUSD" sub={`+${money(23773)} · 7 trades`} color={PF_COLORS.green} />
            <PfMiniStat label="Most Traded" value="XAUUSD" sub="63 trades · 40% win" />
            <PfMiniStat label="Worst" value="BTCUSD" sub={`${money(-10959.76)} · 38 trades`} color={PF_COLORS.red} />
          </div>
        </PfCard>
      </div>

      {/* 14. Analytics overview */}
      <h2 className="mb-4 mt-8 text-xl font-semibold">Analytics Overview</h2>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PfCard>
          <h3 className="mb-3 text-base font-semibold">Equity Curve</h3>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={equityCurve}>
                <CartesianGrid stroke={PF_COLORS.grid} vertical={false} />
                <XAxis dataKey="t" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={56} />
                <Tooltip content={<PfTooltip />} />
                <Line type="monotone" dataKey="equity" name="Equity" stroke={PF_COLORS.purple} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </PfCard>

        <PfCard>
          <h3 className="mb-4 text-base font-semibold">P&L by Symbol</h3>
          <div className="space-y-3">
            {symbolPnl.map((s) => {
              const max = Math.max(...symbolPnl.map((x) => Math.abs(x.pnl)));
              const pos = s.pnl >= 0;
              return (
                <div key={s.symbol} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-xs text-[#9CA3AF]">{s.symbol}</span>
                  <div className="h-2.5 flex-1 rounded-full bg-white/[0.04]">
                    <div className="h-2.5 rounded-full" style={{ width: `${(Math.abs(s.pnl) / max) * 100}%`, background: pos ? PF_COLORS.green : PF_COLORS.red }} />
                  </div>
                  <span className="w-24 text-right text-xs font-semibold tabular-nums" style={{ color: pos ? PF_COLORS.green : PF_COLORS.red }}>
                    {pos ? "+" : ""}{money(s.pnl)}
                  </span>
                </div>
              );
            })}
          </div>
        </PfCard>

        <PfCard>
          <h3 className="mb-3 text-base font-semibold">P&L by Day</h3>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pnlByDay} layout="vertical">
                <CartesianGrid stroke={PF_COLORS.grid} horizontal={false} />
                <XAxis type="number" tick={{ fill: PF_COLORS.axis, fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="day" tick={{ fill: PF_COLORS.axis, fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.03)" }} content={<PfTooltip />} />
                <Bar dataKey="pnl" name="P&L" radius={[0, 4, 4, 0]}>
                  {pnlByDay.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? PF_COLORS.green : PF_COLORS.red} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </PfCard>

        <PfCard>
          <h3 className="mb-4 text-base font-semibold">Win Rate by Symbol</h3>
          <div className="space-y-3">
            {symbolPnl.map((s) => (
              <div key={s.symbol} className="flex items-center gap-3">
                <span className="w-20 shrink-0 text-xs text-[#9CA3AF]">{s.symbol}</span>
                <div className="h-2.5 flex-1 rounded-full bg-white/[0.04]">
                  <div className="h-2.5 rounded-full" style={{ width: `${s.win}%`, background: s.win >= 50 ? PF_COLORS.green : PF_COLORS.red }} />
                </div>
                <span className="w-10 text-right text-xs font-semibold tabular-nums" style={{ color: s.win >= 50 ? PF_COLORS.green : PF_COLORS.red }}>
                  {s.win}%
                </span>
                <span className="w-20 text-right text-[11px] text-[#6B7280]">({s.trades} trades)</span>
              </div>
            ))}
          </div>
        </PfCard>
      </div>

      {/* 15. Bottom metrics */}
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <PfCard className="text-center">
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">Profit Factor</p>
          <p className="mt-2 text-2xl font-bold tabular-nums" style={{ color: PF_COLORS.green }}>1.72</p>
        </PfCard>
        <PfCard className="text-center">
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">Avg Win</p>
          <p className="mt-2 text-2xl font-bold tabular-nums" style={{ color: PF_COLORS.green }}>+{money(2393.41)}</p>
        </PfCard>
        <PfCard className="text-center">
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">Avg Loss</p>
          <p className="mt-2 text-2xl font-bold tabular-nums" style={{ color: PF_COLORS.red }}>{money(-757.04)}</p>
        </PfCard>
        <PfCard className="text-center">
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">Avg RRR</p>
          <p className="mt-2 text-2xl font-bold tabular-nums" style={{ color: PF_COLORS.green }}>3.16:1</p>
        </PfCard>
      </div>
    </PfLayout>
  );
}
