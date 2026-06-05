import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Download,
  Share2,
  Lock,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { GalleryItem, GalleryComment, useGallery } from "@/hooks/useGallery";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface GalleryLightboxProps {
  item: GalleryItem | null;
  items: GalleryItem[];
  isLiked: boolean;
  onLike: () => void;
  onClose: () => void;
  onNavigate: (item: GalleryItem) => void;
}

export function GalleryLightbox({
  item,
  items,
  isLiked,
  onLike,
  onClose,
  onNavigate,
}: GalleryLightboxProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [comments, setComments] = useState<GalleryComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const { getSignedUrl, getComments, addComment, incrementViews } = useGallery();
  const { toast } = useToast();

  const currentIndex = items.findIndex((i) => i.id === item?.id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < items.length - 1;

  useEffect(() => {
    if (item) {
      const loadData = async () => {
        try {
          const url = await getSignedUrl(item.file_url);
          setSignedUrl(url);
          incrementViews(item.id);
          
          setIsLoadingComments(true);
          const itemComments = await getComments(item.id);
          setComments(itemComments);
        } catch (error) {
          console.error("Failed to load data:", error);
        } finally {
          setIsLoadingComments(false);
        }
      };
      loadData();
    }
  }, [item?.id]);

  const handlePrev = () => {
    if (hasPrev) onNavigate(items[currentIndex - 1]);
  };

  const handleNext = () => {
    if (hasNext) onNavigate(items[currentIndex + 1]);
  };

  const handleDownload = async () => {
    if (!signedUrl) return;
    const response = await fetch(signedUrl);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = item?.title || "download";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: item?.title,
        text: item?.description || "",
        url: window.location.href,
      });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: "Link copied to clipboard!" });
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !item) return;
    await addComment.mutateAsync({ itemId: item.id, content: newComment });
    setNewComment("");
    const updatedComments = await getComments(item.id);
    setComments(updatedComments);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex]);

  if (!item) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm"
        onClick={onClose}
      >
        {/* Close Button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-3 top-3 z-50 text-white hover:bg-white/20 sm:right-4 sm:top-4"
          onClick={onClose}
        >
          <X className="w-6 h-6" />
        </Button>

        {/* Navigation Arrows */}
        {hasPrev && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-2 top-1/2 z-50 h-10 w-10 -translate-y-1/2 text-white hover:bg-white/20 sm:left-4 sm:h-12 sm:w-12"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
          >
            <ChevronLeft className="w-8 h-8" />
          </Button>
        )}
        {hasNext && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 z-50 h-10 w-10 -translate-y-1/2 text-white hover:bg-white/20 sm:right-4 sm:h-12 sm:w-12"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
          >
            <ChevronRight className="w-8 h-8" />
          </Button>
        )}

        {/* Main Content */}
        <div
          className="flex h-dvh min-h-0 flex-col lg:flex-row"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Media Area */}
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-4 lg:p-8">
            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="flex h-full w-full items-center justify-center"
            >
              {signedUrl ? (
                item.media_type === "video" ? (
                  <video
                    key={signedUrl}
                    src={signedUrl}
                    controls
                    autoPlay
                    muted
                    playsInline
                    preload="auto"
                    className="block h-auto max-h-full w-auto max-w-full rounded-lg object-contain"
                    onError={(e) => console.error("Gallery lightbox video load error:", item.file_url, e)}
                  />
                ) : (
                  <img
                    src={signedUrl}
                    alt={item.title}
                    className="block h-auto max-h-full w-auto max-w-full rounded-lg object-contain"
                  />
                )
              ) : (
                <div className="animate-pulse bg-muted w-96 h-64 rounded-lg" />
              )}
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="flex max-h-[42dvh] w-full shrink-0 flex-col border-l border-border bg-card/95 backdrop-blur lg:h-full lg:max-h-full lg:w-96">
            <div className="p-6 border-b border-border">
              <div className="flex items-start justify-between mb-3">
                <h2 className="text-xl font-bold text-foreground">{item.title}</h2>
                {item.is_private && (
                  <Badge variant="secondary" className="gap-1">
                    <Lock className="w-3 h-3" />
                    Private
                  </Badge>
                )}
              </div>

              {item.description && (
                <p className="text-muted-foreground text-sm mb-4">
                  {item.description}
                </p>
              )}

              {/* Tags */}
              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {item.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                Uploaded {format(new Date(item.created_at), "MMMM d, yyyy")}
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 p-4 border-b border-border">
              <Button
                variant={isLiked ? "default" : "outline"}
                size="sm"
                className="gap-2"
                onClick={onLike}
              >
                <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
                {item.likes_count}
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={handleDownload}>
                <Download className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={handleShare}>
                <Share2 className="w-4 h-4" />
              </Button>
            </div>

            {/* Comments */}
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-4 border-b border-border">
                <h3 className="font-medium flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  Comments ({comments.length})
                </h3>
              </div>

              <ScrollArea className="flex-1 p-4">
                {isLoadingComments ? (
                  <div className="animate-pulse space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-12 bg-muted rounded" />
                    ))}
                  </div>
                ) : comments.length === 0 ? (
                  <p className="text-muted-foreground text-sm text-center py-4">
                    No comments yet. Be the first!
                  </p>
                ) : (
                  <div className="space-y-4">
                    {comments.map((comment) => (
                      <div key={comment.id} className="space-y-1">
                        <p className="text-sm text-foreground">{comment.content}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(comment.created_at), "MMM d, h:mm a")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>

              {/* Add Comment */}
              <div className="p-4 border-t border-border">
                <div className="flex gap-2">
                  <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                  />
                  <Button
                    size="icon"
                    onClick={handleAddComment}
                    disabled={!newComment.trim()}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
