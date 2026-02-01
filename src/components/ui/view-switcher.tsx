import * as React from "react";
import { motion } from "framer-motion";
import { LayoutGrid, List, Calendar, Kanban, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

type ViewType = "table" | "board" | "calendar" | "timeline" | "gallery";

interface ViewSwitcherProps {
  currentView: ViewType;
  onViewChange: (view: ViewType) => void;
  availableViews?: ViewType[];
  className?: string;
}

const viewIcons: Record<ViewType, React.ElementType> = {
  table: List,
  board: Kanban,
  calendar: Calendar,
  timeline: Clock,
  gallery: LayoutGrid,
};

const viewLabels: Record<ViewType, string> = {
  table: "Table",
  board: "Board",
  calendar: "Calendar",
  timeline: "Timeline",
  gallery: "Gallery",
};

export function ViewSwitcher({
  currentView,
  onViewChange,
  availableViews = ["table", "board", "calendar", "timeline"],
  className,
}: ViewSwitcherProps) {
  return (
    <div className={cn("notion-view-switcher", className)}>
      {availableViews.map((view) => {
        const Icon = viewIcons[view];
        const isActive = currentView === view;

        return (
          <button
            key={view}
            onClick={() => onViewChange(view)}
            className={cn(
              "notion-view-tab",
              isActive && "notion-view-tab-active"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{viewLabels[view]}</span>
            {isActive && (
              <motion.div
                layoutId="viewIndicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

// Database filter tabs (like Notion's filtered views)
interface FilterTabsProps {
  tabs: { id: string; label: string; count?: number; color?: string }[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  className?: string;
}

export function FilterTabs({
  tabs,
  activeTab,
  onTabChange,
  className,
}: FilterTabsProps) {
  return (
    <div className={cn("notion-filter-tabs", className)}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "notion-filter-tab",
              isActive && "notion-filter-tab-active"
            )}
          >
            {tab.color && (
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: tab.color }}
              />
            )}
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span className="notion-filter-tab-count">{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Inline database header with view controls
interface DatabaseHeaderProps {
  title: string;
  icon?: React.ReactNode;
  currentView?: ViewType;
  onViewChange?: (view: ViewType) => void;
  availableViews?: ViewType[];
  children?: React.ReactNode;
}

export function DatabaseHeader({
  title,
  icon,
  currentView,
  onViewChange,
  availableViews,
  children,
}: DatabaseHeaderProps) {
  return (
    <div className="notion-database-header">
      <div className="flex items-center gap-2">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        <h2 className="notion-database-title">{title}</h2>
      </div>
      <div className="flex items-center gap-2">
        {currentView && onViewChange && (
          <ViewSwitcher
            currentView={currentView}
            onViewChange={onViewChange}
            availableViews={availableViews}
          />
        )}
        {children}
      </div>
    </div>
  );
}
