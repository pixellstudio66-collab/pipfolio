import { ReactNode, useCallback } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { useLocation } from "react-router-dom";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { useSidebarState } from "@/hooks/useSidebarState";

interface AppShellProps {
  children: ReactNode;
  /** Content max width. Defaults to a comfortable centered column. */
  width?: "default" | "wide" | "full";
}

const WIDTHS: Record<string, string> = {
  default: "max-w-[1400px]",
  wide: "max-w-[1700px]",
  full: "max-w-none",
};

/**
 * Universal page shell: persistent sidebar + centered, animated content column.
 * Every authenticated page renders inside this so the layout never jumps.
 */
export const AppShell = ({ children, width = "default" }: AppShellProps) => {
  const { isCollapsed, isMobile, toggleMobile } = useSidebarState();
  const location = useLocation();
  const sidebarWidth = isMobile ? 0 : isCollapsed ? 64 : 260;

  // Pointer-reactive glass: feed cursor position to CSS vars for the sheen.
  const handlePointer = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement)?.closest?.(".glass-surface, .liquid-widget, .notion-card, .notion-card-elevated, .pf-glass-card, .tj-card") as HTMLElement | null;
    if (!target) return;
    const r = target.getBoundingClientRect();
    target.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
    target.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
  }, []);

  return (
    <div className="min-h-screen bg-background app-shell pipfolio-workspace" onPointerMove={handlePointer}>
      <NotionSidebar />

      {isMobile && (
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleMobile}
          aria-label="Open navigation"
          className="fixed bottom-5 left-4 z-40 h-12 w-12 rounded-2xl glass-surface flex items-center justify-center text-foreground active:scale-95 transition-transform"
        >
          <Menu className="w-5 h-5" />
        </Button>
      )}

      <main
        style={{ marginLeft: sidebarWidth }}
        className="transition-[margin] duration-300 ease-[cubic-bezier(.4,0,.2,1)]"
      >
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={`mx-auto w-full px-3 sm:px-6 lg:px-8 pb-24 ${WIDTHS[width]}`}
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
};

export default AppShell;
