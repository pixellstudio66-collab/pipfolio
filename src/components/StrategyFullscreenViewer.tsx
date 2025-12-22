import { X, ChevronLeft, ChevronRight, Star, Download } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Strategy } from "@/hooks/useStrategies";
import { useSignedUrl } from "@/hooks/useSignedUrl";
import { StrategyVideo } from "./StrategyVideo";
import { format } from "date-fns";

interface StrategyFullscreenViewerProps {
  strategy: Strategy | null;
  strategies: Strategy[];
  open: boolean;
  onClose: () => void;
  onNavigate: (strategy: Strategy) => void;
  onFavorite: (id: string, isFavorite: boolean) => void;
}

export function StrategyFullscreenViewer({
  strategy,
  strategies,
  open,
  onClose,
  onNavigate,
  onFavorite,
}: StrategyFullscreenViewerProps) {
  const { url: fileUrl } = useSignedUrl(strategy?.file_url || null);
  const { url: thumbnailUrl } = useSignedUrl(strategy?.thumbnail_url || null);

  if (!strategy) return null;

  const currentIndex = strategies.findIndex((s) => s.id === strategy.id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < strategies.length - 1;

  const handlePrev = () => {
    if (hasPrev) {
      onNavigate(strategies[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    if (hasNext) {
      onNavigate(strategies[currentIndex + 1]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") handlePrev();
    if (e.key === "ArrowRight") handleNext();
    if (e.key === "Escape") onClose();
  };

  const displayUrl = fileUrl || thumbnailUrl;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="max-w-[95vw] max-h-[95vh] w-full h-full p-0 gap-0"
        onKeyDown={handleKeyDown}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b bg-card/95 backdrop-blur">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold truncate max-w-md">{strategy.title}</h2>
              <div className="flex gap-2">
                {strategy.category && (
                  <Badge variant="secondary">{strategy.category}</Badge>
                )}
                {strategy.tags.map((tag, i) => (
                  <Badge key={i} variant="outline">{tag}</Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {currentIndex + 1} of {strategies.length}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onFavorite(strategy.id, !strategy.is_favorite)}
              >
                <Star className={`w-5 h-5 ${strategy.is_favorite ? "fill-yellow-400 text-yellow-400" : ""}`} />
              </Button>
              {displayUrl && (
                <Button variant="ghost" size="icon" asChild>
                  <a href={displayUrl} download target="_blank" rel="noopener noreferrer">
                    <Download className="w-5 h-5" />
                  </a>
                </Button>
              )}
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 flex items-center justify-center relative overflow-auto bg-background/50">
            {/* Navigation buttons */}
            {hasPrev && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-background/80 hover:bg-background shadow-lg z-10"
                onClick={handlePrev}
              >
                <ChevronLeft className="w-6 h-6" />
              </Button>
            )}
            {hasNext && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-background/80 hover:bg-background shadow-lg z-10"
                onClick={handleNext}
              >
                <ChevronRight className="w-6 h-6" />
              </Button>
            )}

            {/* Strategy content */}
            <div className="w-full h-full p-8 flex items-center justify-center">
              {strategy.type === "image" && displayUrl ? (
                <img
                  src={displayUrl}
                  alt={strategy.title}
                  className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                />
              ) : strategy.type === "video" && strategy.file_url ? (
                <div className="w-full max-w-5xl aspect-video">
                  <StrategyVideo
                    filePath={strategy.file_url}
                    className="w-full h-full rounded-lg shadow-2xl"
                  />
                </div>
              ) : strategy.type === "pdf" && displayUrl ? (
                <iframe
                  src={displayUrl}
                  className="w-full h-full rounded-lg shadow-2xl"
                  title={strategy.title}
                />
              ) : (
                <div className="max-w-4xl w-full bg-card rounded-xl p-8 shadow-2xl">
                  <div
                    className="prose prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: strategy.content || "" }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t bg-card/95 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Last updated: {format(new Date(strategy.updated_at), "MMMM d, yyyy 'at' h:mm a")}
              </span>
              {strategy.content && strategy.type !== "note" && (
                <p className="text-sm text-muted-foreground max-w-xl truncate">
                  {strategy.content}
                </p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
