import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Eye, Play, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GalleryItem, useGallery } from "@/hooks/useGallery";
import { format } from "date-fns";

interface GalleryCardProps {
  item: GalleryItem;
  isLiked: boolean;
  onLike: () => void;
  onClick: () => void;
}

export function GalleryCard({ item, isLiked, onLike, onClick }: GalleryCardProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { getSignedUrl } = useGallery();

  useEffect(() => {
    const loadUrl = async () => {
      try {
        const url = await getSignedUrl(item.file_url);
        setSignedUrl(url);
      } catch (error) {
        console.error("Failed to get signed URL:", error);
      }
    };
    loadUrl();
  }, [item.file_url, getSignedUrl]);

  useEffect(() => {
    if (item.media_type !== "video") return;
    const el = videoRef.current;
    if (!el) return;

    if (isHovered) {
      const p = el.play();
      if (p) p.catch(() => {});
    } else {
      el.pause();
      try {
        el.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }, [isHovered, item.media_type]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Card
        className="overflow-hidden cursor-pointer group bg-card border-border hover:border-primary/50 transition-all duration-300"
        style={{ boxShadow: isHovered ? "var(--shadow-glow)" : undefined }}
        onClick={onClick}
      >
        {/* Media Preview */}
        <div className="relative aspect-video min-h-[150px] max-h-[400px] overflow-hidden bg-muted">
          {signedUrl ? (
            item.media_type === "video" ? (
              <div className="relative w-full h-full">
                <video
                  ref={videoRef}
                  src={signedUrl}
                  className="w-full h-full object-cover"
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onError={(e) => console.error("Gallery video preview failed:", item.file_url, e)}
                />
                <div
                  className={`absolute inset-0 flex items-center justify-center bg-black/30 transition-opacity ${
                    isHovered ? "opacity-0" : "opacity-100"
                  }`}
                >
                  <Play className="w-12 h-12 text-white" />
                </div>
              </div>
            ) : (
              <img
                src={signedUrl}
                alt={item.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            )
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="animate-pulse bg-muted-foreground/20 w-full h-48" />
            </div>
          )}

          {/* Private Badge */}
          {item.is_private && (
            <Badge
              variant="secondary"
              className="absolute top-2 left-2 gap-1"
            >
              <Lock className="w-3 h-3" />
              Private
            </Badge>
          )}

          {/* Hover Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: isHovered ? 1 : 0 }}
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none"
          />
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          <h3 className="font-semibold text-foreground line-clamp-1">{item.title}</h3>

          {/* Tags */}
          {item.tags && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {item.tags.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{item.tags.length - 3}
                </Badge>
              )}
            </div>
          )}

          {/* Stats & Date */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-3">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onLike();
                }}
                className={`flex items-center gap-1 transition-colors hover:text-destructive ${
                  isLiked ? "text-destructive" : ""
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
                {item.likes_count}
              </button>
              <span className="flex items-center gap-1">
                <MessageCircle className="w-4 h-4" />
                {item.comments_count}
              </span>
              <span className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                {item.views_count}
              </span>
            </div>
            <span className="text-xs">
              {format(new Date(item.created_at), "MMM d")}
            </span>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
