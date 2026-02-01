import * as React from "react";
import { motion } from "framer-motion";
import { GripVertical, MoreHorizontal, ChevronRight, ChevronDown, Trash2, Copy, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface BlockProps {
  children: React.ReactNode;
  title?: string;
  icon?: React.ReactNode;
  className?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  onDelete?: () => void;
  onDuplicate?: () => void;
  onSettings?: () => void;
  draggable?: boolean;
  variant?: "default" | "card" | "callout" | "metric" | "transparent";
}

export function Block({
  children,
  title,
  icon,
  className,
  collapsible = false,
  defaultCollapsed = false,
  onDelete,
  onDuplicate,
  onSettings,
  draggable = false,
  variant = "default",
}: BlockProps) {
  const [isCollapsed, setIsCollapsed] = React.useState(defaultCollapsed);
  const [isHovered, setIsHovered] = React.useState(false);

  const variantStyles = {
    default: "bg-transparent",
    card: "notion-block-card",
    callout: "notion-block-callout",
    metric: "notion-block-metric",
    transparent: "bg-transparent border-none",
  };

  return (
    <motion.div
      className={cn(
        "notion-block group relative",
        variantStyles[variant],
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Block Controls - Show on hover */}
      <div
        className={cn(
          "absolute -left-8 top-1/2 -translate-y-1/2 flex items-center gap-0.5 transition-opacity duration-150",
          isHovered ? "opacity-100" : "opacity-0"
        )}
      >
        {draggable && (
          <button className="notion-block-handle cursor-grab active:cursor-grabbing">
            <GripVertical className="h-4 w-4 text-muted-foreground/50" />
          </button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="notion-block-handle">
              <MoreHorizontal className="h-4 w-4 text-muted-foreground/50" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="notion-dropdown">
            {onDuplicate && (
              <DropdownMenuItem onClick={onDuplicate}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicate
              </DropdownMenuItem>
            )}
            {onSettings && (
              <DropdownMenuItem onClick={onSettings}>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </DropdownMenuItem>
            )}
            {onDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onDelete} className="text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Block Header */}
      {(title || icon || collapsible) && (
        <div
          className={cn(
            "flex items-center gap-2 mb-2",
            collapsible && "cursor-pointer select-none"
          )}
          onClick={() => collapsible && setIsCollapsed(!isCollapsed)}
        >
          {collapsible && (
            <motion.div
              animate={{ rotate: isCollapsed ? 0 : 90 }}
              transition={{ duration: 0.15 }}
            >
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </motion.div>
          )}
          {icon && <span className="text-muted-foreground">{icon}</span>}
          {title && (
            <h3 className="notion-block-title">{title}</h3>
          )}
        </div>
      )}

      {/* Block Content */}
      <motion.div
        initial={false}
        animate={{
          height: collapsible && isCollapsed ? 0 : "auto",
          opacity: collapsible && isCollapsed ? 0 : 1,
        }}
        transition={{ duration: 0.2 }}
        className="overflow-hidden"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

// Metric Block for KPIs
interface MetricBlockProps {
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: React.ReactNode;
  variant?: "default" | "success" | "danger" | "warning";
}

export function MetricBlock({
  label,
  value,
  change,
  changeLabel,
  icon,
  variant = "default",
}: MetricBlockProps) {
  const variantColors = {
    default: "text-foreground",
    success: "text-emerald-400",
    danger: "text-red-400",
    warning: "text-amber-400",
  };

  return (
    <div className="notion-block-metric">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </div>
      <div className={cn("text-2xl font-semibold", variantColors[variant])}>
        {value}
      </div>
      {typeof change !== "undefined" && (
        <div className="flex items-center gap-1 mt-1">
          <span
            className={cn(
              "text-xs font-medium",
              change >= 0 ? "text-success" : "text-destructive"
            )}
          >
            {change >= 0 ? "+" : ""}
            {change}%
          </span>
          {changeLabel && (
            <span className="text-xs text-muted-foreground">{changeLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}

// Callout Block
interface CalloutBlockProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  variant?: "default" | "info" | "warning" | "success" | "danger";
  className?: string;
}

export function CalloutBlock({
  children,
  icon,
  variant = "default",
  className,
}: CalloutBlockProps) {
  const variantStyles = {
    default: "bg-muted/30 border-muted-foreground/20",
    info: "bg-blue-500/10 border-blue-500/30",
    warning: "bg-amber-500/10 border-amber-500/30",
    success: "bg-emerald-500/10 border-emerald-500/30",
    danger: "bg-red-500/10 border-red-500/30",
  };

  return (
    <div
      className={cn(
        "notion-block-callout",
        variantStyles[variant],
        className
      )}
    >
      {icon && <span className="text-lg">{icon}</span>}
      <div className="flex-1">{children}</div>
    </div>
  );
}

// Toggle Block
interface ToggleBlockProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  icon?: React.ReactNode;
}

export function ToggleBlock({
  title,
  children,
  defaultOpen = false,
  icon,
}: ToggleBlockProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);

  return (
    <div className="notion-toggle">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 w-full text-left py-1 hover:bg-muted/30 rounded transition-colors"
      >
        <motion.div
          animate={{ rotate: isOpen ? 90 : 0 }}
          transition={{ duration: 0.15 }}
        >
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </motion.div>
        {icon && <span>{icon}</span>}
        <span className="font-medium">{title}</span>
      </button>
      <motion.div
        initial={false}
        animate={{
          height: isOpen ? "auto" : 0,
          opacity: isOpen ? 1 : 0,
        }}
        transition={{ duration: 0.2 }}
        className="overflow-hidden pl-6"
      >
        <div className="py-2">{children}</div>
      </motion.div>
    </div>
  );
}
