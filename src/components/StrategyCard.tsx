import { Star, FileText, Image as ImageIcon, FileType, Trash2, Edit, Download, Maximize2, Video } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Strategy } from "@/hooks/useStrategies";
import { StrategyImage } from "./StrategyImage";
import { StrategyVideo } from "./StrategyVideo";
import { useSignedUrl } from "@/hooks/useSignedUrl";
import { format } from "date-fns";

interface StrategyCardProps {
  strategy: Strategy;
  onFavorite: (id: string, isFavorite: boolean) => void;
  onDelete: (id: string) => void;
  onEdit: (strategy: Strategy) => void;
  onView?: (strategy: Strategy) => void;
}

export function StrategyCard({ strategy, onFavorite, onDelete, onEdit, onView }: StrategyCardProps) {
  const { url: fileUrl } = useSignedUrl(strategy.file_url);
  
  const getIcon = () => {
    switch (strategy.type) {
      case "image":
        return <ImageIcon className="w-4 h-4" />;
      case "video":
        return <Video className="w-4 h-4" />;
      case "pdf":
        return <FileType className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <Card className="group hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer" onClick={() => onView?.(strategy)}>
      {(strategy.thumbnail_url || strategy.type === "video") && (
        <div className="aspect-video overflow-hidden bg-muted relative">
          {strategy.type === "video" && strategy.file_url ? (
            <StrategyVideo
              filePath={strategy.file_url}
              className="w-full h-full object-cover"
              preview
            />
          ) : strategy.thumbnail_url ? (
            <StrategyImage
              filePath={strategy.thumbnail_url}
              alt={strategy.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : null}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center pointer-events-none">
            <Maximize2 className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>
      )}
      
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {getIcon()}
            <h3 className="font-semibold truncate">{strategy.title}</h3>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              onFavorite(strategy.id, !strategy.is_favorite);
            }}
          >
            <Star className={`w-4 h-4 ${strategy.is_favorite ? "fill-yellow-400 text-yellow-400" : ""}`} />
          </Button>
        </div>

        {strategy.content && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {strategy.content}
          </p>
        )}

        <div className="flex flex-wrap gap-1">
          {strategy.category && (
            <Badge variant="secondary">{strategy.category}</Badge>
          )}
          {strategy.tags.map((tag, i) => (
            <Badge key={i} variant="outline">{tag}</Badge>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
          <span>{format(new Date(strategy.updated_at), "MMM d, yyyy")}</span>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(strategy);
              }}
            >
              <Edit className="w-3 h-3" />
            </Button>
            {fileUrl && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                asChild
                onClick={(e) => e.stopPropagation()}
              >
                <a href={fileUrl} download target="_blank" rel="noopener noreferrer">
                  <Download className="w-3 h-3" />
                </a>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(strategy.id);
              }}
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
