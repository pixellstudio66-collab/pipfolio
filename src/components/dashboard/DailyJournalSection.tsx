import { motion } from "framer-motion";
import { BookOpen, Calendar, CheckCircle2, XCircle, Plus, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useJournalEntries } from "@/hooks/useJournalEntries";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export const DailyJournalSection = () => {
  const { entries, isLoading } = useJournalEntries();
  const recentEntries = entries.slice(0, 4);

  const getEmotionBadge = (content: string) => {
    const lowerContent = content.toLowerCase();
    if (lowerContent.includes("calm") || lowerContent.includes("confident")) {
      return { label: "Calm", variant: "success" as const };
    }
    if (lowerContent.includes("fear") || lowerContent.includes("nervous")) {
      return { label: "Fear", variant: "danger" as const };
    }
    if (lowerContent.includes("fomo") || lowerContent.includes("rush")) {
      return { label: "FOMO", variant: "warning" as const };
    }
    return { label: "Focused", variant: "muted" as const };
  };

  const getBadgeStyles = (variant: "success" | "danger" | "warning" | "muted") => {
    switch (variant) {
      case "success":
        return "notion-badge-success";
      case "danger":
        return "notion-badge-danger";
      case "warning":
        return "notion-badge-warning";
      default:
        return "notion-badge-muted";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="notion-card-elevated p-6"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="notion-section-header mb-0">
          <div className="notion-section-indicator bg-accent" />
          <BookOpen className="w-4 h-4 text-muted-foreground/70" />
          <h3 className="notion-section-title">Daily Journal</h3>
        </div>
        <Link to="/notes">
          <Button variant="ghost" size="sm" className="gap-1.5 text-xs h-8 px-2.5 hover:bg-muted/50">
            <Plus className="w-3 h-3" />
            New Entry
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : recentEntries.length === 0 ? (
        <div className="text-center py-10">
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-muted/50 flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-muted-foreground/50" />
          </div>
          <p className="text-sm text-muted-foreground mb-3">No journal entries yet</p>
          <Link to="/notes">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Plus className="w-3 h-3" />
              Create your first entry
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {recentEntries.map((entry, index) => {
            const emotion = getEmotionBadge(entry.content);
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + index * 0.05 }}
              >
                <Link to="/notes">
                  <div className="group p-3 rounded-lg border border-border/20 hover:border-border/40 hover:bg-muted/20 transition-all duration-200 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          <span className="font-medium">
                            {format(new Date(entry.entry_date), "MMM d")}
                          </span>
                        </div>
                        <span className={`${getBadgeStyles(emotion.variant)}`}>
                          {emotion.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {entry.content.length > 50 ? (
                          <CheckCircle2 className="w-4 h-4 text-success/70" />
                        ) : (
                          <XCircle className="w-4 h-4 text-muted-foreground/40" />
                        )}
                        <ArrowRight className="w-3 h-3 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground/70 mt-2 line-clamp-1">
                      {entry.content.replace(/<[^>]*>/g, '').substring(0, 80)}...
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}

      <Link to="/notes" className="block mt-4">
        <Button variant="ghost" size="sm" className="w-full text-xs h-9 border border-border/30 hover:bg-muted/30">
          View All Journal Entries
        </Button>
      </Link>
    </motion.div>
  );
};
