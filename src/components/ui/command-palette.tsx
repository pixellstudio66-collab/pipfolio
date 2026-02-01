import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import {
  LayoutDashboard,
  BookOpen,
  Calendar,
  FolderOpen,
  TestTube2,
  Image,
  Brain,
  TrendingUp,
  Plus,
  Search,
  Settings,
  Shield,
  Calculator,
  FileText,
  Target,
  Sparkles,
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();

  const handleSelect = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  const navigationItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard", shortcut: "⌘D" },
    { icon: BookOpen, label: "Journal", path: "/journal", shortcut: "⌘J" },
    { icon: Calendar, label: "Calendar", path: "/calendar", shortcut: "⌘C" },
    { icon: FolderOpen, label: "Strategy Vault", path: "/strategy-vault", shortcut: "⌘S" },
    { icon: TestTube2, label: "Backtesting", path: "/backtesting", shortcut: "⌘B" },
    { icon: Image, label: "Gallery", path: "/trading-gallery", shortcut: "⌘G" },
    { icon: Brain, label: "AI Insights", path: "/ai-insights", shortcut: "⌘I" },
    { icon: Shield, label: "Trading Rules", path: "/trading-rules", shortcut: "⌘R" },
    { icon: Calculator, label: "Risk Management", path: "/risk-management" },
    { icon: Target, label: "Goals", path: "/goals" },
  ];

  const quickActions = [
    { icon: Plus, label: "New Trade", path: "/new-trade", description: "Log a new trade" },
    { icon: FileText, label: "New Journal Entry", path: "/journal", description: "Write journal entry" },
    { icon: Sparkles, label: "Ask AI", path: "/ai-insights", description: "Get AI-powered insights" },
  ];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <Command className="notion-command-palette">
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          
          <CommandGroup heading="Quick Actions">
            {quickActions.map((action) => (
              <CommandItem
                key={action.path}
                onSelect={() => handleSelect(action.path)}
                className="notion-command-item"
              >
                <action.icon className="h-4 w-4 mr-3 text-muted-foreground" />
                <div className="flex flex-col">
                  <span>{action.label}</span>
                  <span className="text-xs text-muted-foreground">{action.description}</span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Navigation">
            {navigationItems.map((item) => (
              <CommandItem
                key={item.path}
                onSelect={() => handleSelect(item.path)}
                className="notion-command-item"
              >
                <item.icon className="h-4 w-4 mr-3 text-muted-foreground" />
                <span>{item.label}</span>
                {item.shortcut && (
                  <CommandShortcut className="text-muted-foreground/60">
                    {item.shortcut}
                  </CommandShortcut>
                )}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Settings">
            <CommandItem
              onSelect={() => handleSelect("/themes")}
              className="notion-command-item"
            >
              <Settings className="h-4 w-4 mr-3 text-muted-foreground" />
              <span>Themes & Appearance</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

// Hook for command palette keyboard shortcut
export function useCommandPalette() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return { open, setOpen };
}
