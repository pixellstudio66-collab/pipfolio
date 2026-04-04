import { useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { lazy, Suspense, useRef } from "react";

const Charts = lazy(() => import("@/pages/Charts"));

/**
 * Renders the Charts page persistently in the DOM.
 * When the user navigates away, the Charts component is hidden via CSS
 * but NOT unmounted — preserving all TradingView iframe state, drawings,
 * indicators, and analysis.
 */
export function PersistentCharts() {
  const location = useLocation();
  const { user } = useAuth();
  const hasVisited = useRef(false);

  const isChartsRoute = location.pathname === "/charts";

  // Only mount Charts once the user has visited it
  if (isChartsRoute) {
    hasVisited.current = true;
  }

  if (!hasVisited.current || !user) return null;

  return (
    <div
      style={{
        position: isChartsRoute ? "relative" : "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: isChartsRoute ? "auto" : -1,
        visibility: isChartsRoute ? "visible" : "hidden",
        pointerEvents: isChartsRoute ? "auto" : "none",
      }}
    >
      <Suspense fallback={null}>
        <Charts />
      </Suspense>
    </div>
  );
}
