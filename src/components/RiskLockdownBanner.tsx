import { Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { useRiskLockdown } from "@/hooks/useRiskLockdown";

export const RiskLockdownBanner = () => {
  const { locked, remainingLabel } = useRiskLockdown();
  if (!locked) return null;
  return (
    <div className="sticky top-0 z-40 border-b border-red-500/30 bg-gradient-to-r from-red-950/80 via-rose-950/70 to-red-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-3 text-sm">
        <Lock className="w-4 h-4 text-red-400 shrink-0" />
        <span className="text-white/90 font-semibold">Risk Lockdown Mode active</span>
        <span className="text-white/60 hidden sm:inline">
          New trade entries are blocked{remainingLabel ? ` · ${remainingLabel} remaining` : ""}. Use this time to journal and review.
        </span>
        <Link
          to="/ai-intelligence"
          className="ml-auto text-xs px-3 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-white/90"
        >
          Manage
        </Link>
      </div>
    </div>
  );
};
