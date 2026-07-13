import { ArrowLeft, LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  backTo?: string;
  /** Optional extra action buttons rendered on the right (desktop). Auto-hidden on mobile. */
  actions?: ReactNode;
  /** Optional primary action, always visible (mobile too). */
  primaryAction?: ReactNode;
}

/**
 * Consistent, mobile-safe page header used across sub-pages.
 * - Never vertically wraps the title
 * - Collapses extra nav on mobile (sidebar handles it)
 */
export const PageHeader = ({
  title,
  subtitle,
  icon: Icon,
  backTo = "/dashboard",
  actions,
  primaryAction,
}: PageHeaderProps) => {
  return (
    <header className="sticky top-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
        <Link to={backTo} className="flex-shrink-0">
          <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Back">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            {Icon && <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-primary flex-shrink-0" />}
            <h1 className="text-base sm:text-xl font-semibold tracking-tight truncate">
              {title}
            </h1>
          </div>
          {subtitle && (
            <p className="text-[11px] sm:text-xs text-muted-foreground truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {primaryAction}
          <div className="hidden md:flex items-center gap-1">
            {actions}
          </div>
          <ShaderSelector />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};
