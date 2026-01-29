import { motion } from "framer-motion";
import { BookOpen, Calendar, Brain, CheckCircle2, XCircle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { useJournalEntries } from "@/hooks/useJournalEntries";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export const DailyJournalSection = () => {
  const { entries, isLoading } = useJournalEntries();
  const recentEntries = entries.slice(0, 5);

  const getEmotionBadge = (content: string) => {
    const lowerContent = content.toLowerCase();
    if (lowerContent.includes("calm") || lowerContent.includes("confident")) {
      return { label: "Calm", color: "bg-success/20 text-success" };
    }
    if (lowerContent.includes("fear") || lowerContent.includes("nervous")) {
      return { label: "Fear", color: "bg-destructive/20 text-destructive" };
    }
    if (lowerContent.includes("fomo") || lowerContent.includes("rush")) {
      return { label: "FOMO", color: "bg-orange-500/20 text-orange-500" };
    }
    return { label: "Focused", color: "bg-primary/20 text-primary" };
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-accent rounded-full" />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Daily Journal
          </h3>
        </div>
        <Link to="/notes">
          <Button variant="ghost" size="sm" className="gap-1 text-xs">
            <Plus className="w-3 h-3" />
            New Entry
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : recentEntries.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No journal entries yet</p>
          <Link to="/notes">
            <Button variant="link" size="sm" className="mt-2">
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
                <Card className="p-3 hover:bg-muted/30 transition-colors cursor-pointer border-border/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="font-medium">
                          {format(new Date(entry.entry_date), "MMM d, yyyy")}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 text-xs rounded-full ${emotion.color}`}>
                        {emotion.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {entry.content.length > 50 ? (
                        <CheckCircle2 className="w-4 h-4 text-success" />
                      ) : (
                        <XCircle className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-1">
                    {entry.content.replace(/<[^>]*>/g, '').substring(0, 100)}...
                  </p>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <Link to="/notes" className="block mt-4">
        <Button variant="outline" size="sm" className="w-full text-xs">
          View All Journal Entries
        </Button>
      </Link>
    </motion.div>
  );
};
