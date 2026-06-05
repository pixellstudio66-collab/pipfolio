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
        className="!left-1/2 !top-1/2 w-[calc(100vw-1rem)] h-[calc(100dvh-1rem)] sm:w-[min(96vw,1400px)] sm:h-[min(92dvh,920px)] max-w-none max-h-none !-translate-x-1/2 !-translate-y-1/2 p-0 gap-0 overflow-hidden rounded-xl [&>button]:hidden"
        onKeyDown={handleKeyDown}
      >
        <div className="flex h-full min-h-0 flex-col">
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b bg-card/95 p-3 backdrop-blur sm:p-4">
            <div className="min-w-0 flex-1">
              <h2 className="max-w-[calc(100vw-7rem)] truncate text-base font-semibold sm:max-w-md sm:text-xl">{strategy.title}</h2>
              <div className="mt-2 hidden flex-wrap gap-2 sm:flex">
                {strategy.category && (
                  <Badge variant="secondary">{strategy.category}</Badge>
                )}
                {strategy.tags.map((tag, i) => (
                  <Badge key={i} variant="outline">{tag}</Badge>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <span className="hidden text-sm text-muted-foreground sm:inline">
                {currentIndex + 1} of {strategies.length}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="hidden sm:inline-flex"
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
              <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-background/50">
            {/* Navigation buttons */}
            {hasPrev && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-2 top-1/2 z-10 h-10 w-10 -translate-y-1/2 rounded-full bg-background/80 shadow-lg hover:bg-background sm:left-4 sm:h-12 sm:w-12"
                onClick={handlePrev}
              >
                <ChevronLeft className="w-6 h-6" />
              </Button>
            )}
            {hasNext && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 z-10 h-10 w-10 -translate-y-1/2 rounded-full bg-background/80 shadow-lg hover:bg-background sm:right-4 sm:h-12 sm:w-12"
                onClick={handleNext}
              >
                <ChevronRight className="w-6 h-6" />
              </Button>
            )}

            {/* Strategy content */}
            <div className="flex h-full w-full items-center justify-center p-3 sm:p-6">
              {strategy.type === "image" && displayUrl ? (
                <img
                  src={displayUrl}
                  alt={strategy.title}
                  className="block h-auto max-h-full w-auto max-w-full object-contain rounded-lg shadow-2xl"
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
          <div className="shrink-0 border-t bg-card/95 p-3 backdrop-blur sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-xs text-muted-foreground sm:text-sm">
                Last updated: {format(new Date(strategy.updated_at), "MMMM d, yyyy 'at' h:mm a")}
              </span>
              {strategy.content && strategy.type !== "note" && (
                <p className="hidden max-w-xl truncate text-sm text-muted-foreground sm:block">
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
