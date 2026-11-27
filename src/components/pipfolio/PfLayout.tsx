import { ReactNode, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Home, Monitor, Wallet, Trophy, Layers, Flame, Newspaper, CalendarDays,
  Share2, GitCompare, ShieldCheck, Ticket, Settings, LifeBuoy, BookOpen,
  Search, Grid2x2, HelpCircle, ShoppingCart, Bell, Plus, PanelLeft, BarChart3, Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { pipfolioLogo } from "@/lib/brand";

const GROUPS = [
  {
    label: "Main",
    items: [
      { title: "Home", url: "/pipfolio", icon: Home },
      { title: "Web Terminal", url: "/pipfolio/terminal", icon: Monitor },
      { title: "Payouts", url: "/pipfolio/payouts", icon: Wallet },
      { title: "Leaderboard", url: "/pipfolio/leaderboard", icon: Trophy },
      { title: "Accounts", url: "/pipfolio/accounts", icon: Layers },
    ],
  },
  {
    label: "Analytics",
    items: [
      { title: "Performance", url: "/pipfolio/performance", icon: BarChart3 },
      { title: "Trading Calendar", url: "/pipfolio/calendar", icon: CalendarDays },
      { title: "Pipfolio AI", url: "/pipfolio/ai", icon: Sparkles },
      { title: "Market Heatmap", url: "/pipfolio/heatmap", icon: Flame },
      { title: "Market News", url: "/pipfolio/news", icon: Newspaper },
    ],
  },
  {
    label: "Other",
    items: [
      { title: "Affiliate", url: "/pipfolio/affiliate", icon: Share2 },
      { title: "Account Comparison", url: "/pipfolio/compare", icon: GitCompare },
      { title: "Data & Privacy", url: "/pipfolio/privacy", icon: ShieldCheck },
      { title: "Coupon Codes", url: "/pipfolio/coupons", icon: Ticket },
    ],
  },
  {
    label: "Help",
    items: [
      { title: "Settings", url: "/pipfolio/settings", icon: Settings },
      { title: "Support", url: "/pipfolio/support", icon: LifeBuoy },
      { title: "Rules", url: "/pipfolio/rules", icon: BookOpen },
    ],
  },
];

export const PfLayout = ({ children }: { children: ReactNode }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="pf-scope flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden shrink-0 flex-col border-r border-border/70 bg-card/85 transition-all duration-300 md:flex",
          collapsed ? "w-[76px]" : "w-[240px]"
        )}
      >
        <div className="flex items-center gap-2 px-5 py-5">
          <img src={pipfolioLogo} alt="Pipfolio" className="h-8 w-8 object-contain" />
          {!collapsed && <span className="text-[15px] font-bold tracking-tight">Pipfolio</span>}
        </div>

        <div className="px-3">
          <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
            <Plus className="h-4 w-4" />
            {!collapsed && "New Challenge"}
          </button>
        </div>

        <nav className="mt-5 flex-1 space-y-5 overflow-y-auto px-3 pb-6">
          {GROUPS.map((g) => (
            <div key={g.label}>
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {g.label}
                </p>
              )}
              <div className="space-y-0.5">
                {g.items.map((it) => {
                  const active = pathname === it.url;
                  return (
                    <NavLink
                      key={it.url}
                      to={it.url}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition-colors",
                        active
                          ? "bg-accent font-medium text-accent-foreground"
                          : "text-muted-foreground hover:bg-accent/70 hover:text-foreground"
                      )}
                      title={it.title}
                    >
                      <it.icon className="h-4 w-4 shrink-0" style={active ? { color: "hsl(var(--primary))" } : undefined} />
                      {!collapsed && <span className="truncate">{it.title}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      <div className={cn("flex min-w-0 flex-1 flex-col transition-all duration-300", collapsed ? "md:ml-[76px]" : "md:ml-[240px]")}>
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border/70 bg-background/90 px-4 py-3 backdrop-blur sm:px-6">
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="hidden h-9 w-9 place-items-center rounded-lg border border-border/70 text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground md:grid"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search"
              className="h-9 w-full rounded-lg border border-border/70 bg-card/80 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
            />
          </div>
          <div className="ml-auto flex items-center gap-2">
            {[Grid2x2, HelpCircle, ShoppingCart, Bell].map((Icon, i) => (
              <button
                key={i}
                className="hidden h-9 w-9 place-items-center rounded-full border border-border/70 bg-card/80 text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground sm:grid"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
            <div className="flex items-center gap-2 rounded-full border border-border/70 bg-card/80 py-1 pl-1 pr-3">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">J</span>
              <div className="leading-tight">
                <p className="text-xs font-medium">John Doe</p>
                <p className="text-[10px] text-muted-foreground">User1</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile nav */}
        <div className="flex gap-2 overflow-x-auto border-b border-border/70 px-4 py-2 md:hidden">
          {GROUPS[1].items.slice(0, 3).concat(GROUPS[0].items[0]).map((it) => (
            <NavLink
              key={it.url}
              to={it.url}
              className={cn(
                "whitespace-nowrap rounded-full px-3 py-1.5 text-xs",
                pathname === it.url ? "bg-accent text-accent-foreground" : "text-muted-foreground"
              )}
            >
              {it.title}
            </NavLink>
          ))}
        </div>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};
