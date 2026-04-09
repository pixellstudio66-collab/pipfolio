import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useGallery, GalleryItem } from "@/hooks/useGallery";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { GalleryUploadDialog } from "@/components/gallery/GalleryUploadDialog";
import { GalleryFilters } from "@/components/gallery/GalleryFilters";
import { GalleryCard } from "@/components/gallery/GalleryCard";
import { GalleryLightbox } from "@/components/gallery/GalleryLightbox";
import { ImageIcon, ArrowLeft, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { downloadAllFiles } from "@/utils/downloadAll";

const TradingGallery = () => {
  const { signOut } = useAuth();
  const { galleryItems, isLoading, userLikes, toggleLike } = useGallery();
  const { toast } = useToast();

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [privacyFilter, setPrivacyFilter] = useState<"all" | "public" | "private">("all");
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null);

  // Filter and sort items
  const filteredItems = useMemo(() => {
    let items = [...galleryItems];

    // Privacy filter
    if (privacyFilter === "public") {
      items = items.filter((i) => !i.is_private);
    } else if (privacyFilter === "private") {
      items = items.filter((i) => i.is_private);
    }

    // Tag filter
    if (selectedTag !== "All") {
      items = items.filter((i) => i.tags?.includes(selectedTag));
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(query) ||
          i.tags?.some((t) => t.toLowerCase().includes(query))
      );
    }

    // Sort
    switch (sortBy) {
      case "oldest":
        items.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        break;
      case "most-liked":
        items.sort((a, b) => b.likes_count - a.likes_count);
        break;
      case "most-viewed":
        items.sort((a, b) => b.views_count - a.views_count);
        break;
      default:
        items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return items;
  }, [galleryItems, privacyFilter, selectedTag, searchQuery, sortBy]);

  const handleLike = (itemId: string) => {
    toggleLike.mutate(itemId);
  };

  const handleDownloadAll = async () => {
    const downloadable = filteredItems.filter((i) => i.file_url);
    if (downloadable.length === 0) {
      toast({ title: "Nothing to download", description: "No files found.", variant: "destructive" });
      return;
    }
    setIsDownloading(true);
    const items = downloadable.map((i) => ({ title: i.title, file_url: i.file_url, bucket: "gallery-media" }));
    const result = await downloadAllFiles(items, (current, total) => {
      setDownloadProgress(`${current}/${total}`);
    });
    setIsDownloading(false);
    setDownloadProgress("");
    toast({
      title: "Download Complete",
      description: `${result.success} files downloaded${result.failed > 0 ? `, ${result.failed} failed` : ""}`,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading gallery...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background/80">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <h1 className="text-2xl font-bold">Trade Pro</h1>
              <nav className="hidden md:flex gap-6">
                <Link to="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">Dashboard</Link>
                <Link to="/journal" className="text-muted-foreground hover:text-foreground transition-colors">Trades</Link>
                <Link to="/calendar" className="text-muted-foreground hover:text-foreground transition-colors">Calendar</Link>
                <Link to="/goals" className="text-muted-foreground hover:text-foreground transition-colors">Goals</Link>
                <Link to="/risk" className="text-muted-foreground hover:text-foreground transition-colors">Risk</Link>
                <Link to="/ai-insights" className="text-muted-foreground hover:text-foreground transition-colors">AI Insights</Link>
                <Link to="/backtesting" className="text-muted-foreground hover:text-foreground transition-colors">Backtesting</Link>
                <Link to="/strategy-vault" className="text-muted-foreground hover:text-foreground transition-colors">Strategy Vault</Link>
                <Link to="/gallery" className="text-primary font-medium">Gallery</Link>
                <Link to="/notes" className="text-muted-foreground hover:text-foreground transition-colors">Notes</Link>
                <Link to="/cars" className="text-muted-foreground hover:text-foreground transition-colors">Cars</Link>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <ShaderSelector />
              <ThemeToggle />
              <Button variant="outline" onClick={signOut}>Sign Out</Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-2">Trading Gallery</h2>
            <p className="text-muted-foreground">
              Showcase your trading journey with charts, screenshots, and inspiration
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleDownloadAll}
              disabled={isDownloading}
              className="gap-2"
            >
              <Download className="w-4 h-4" />
              {isDownloading ? `Downloading ${downloadProgress}...` : "Download All"}
            </Button>
            <GalleryUploadDialog />
          </div>
        </div>

        {/* Filters */}
        <div className="mb-8">
          <GalleryFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedTag={selectedTag}
            onTagChange={setSelectedTag}
            sortBy={sortBy}
            onSortChange={setSortBy}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            privacyFilter={privacyFilter}
            onPrivacyFilterChange={setPrivacyFilter}
          />
        </div>

        {/* Gallery Grid */}
        {filteredItems.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <ImageIcon className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No media yet</h3>
            <p className="text-muted-foreground mb-6">
              {searchQuery || selectedTag !== "All"
                ? "No items match your filters"
                : "Start building your trading gallery"}
            </p>
            <GalleryUploadDialog />
          </motion.div>
        ) : viewMode === "grid" ? (
          <motion.div
            layout
            className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4"
          >
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <div key={item.id} className="break-inside-avoid">
                  <GalleryCard
                    item={item}
                    isLiked={userLikes.includes(item.id)}
                    onLike={() => handleLike(item.id)}
                    onClick={() => setSelectedItem(item)}
                  />
                </div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div layout className="space-y-4">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <GalleryCard
                  key={item.id}
                  item={item}
                  isLiked={userLikes.includes(item.id)}
                  onLike={() => handleLike(item.id)}
                  onClick={() => setSelectedItem(item)}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Stats */}
        {filteredItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-8 text-center text-sm text-muted-foreground"
          >
            Showing {filteredItems.length} of {galleryItems.length} items
          </motion.div>
        )}
      </main>

      {/* Lightbox */}
      {selectedItem && (
        <GalleryLightbox
          item={selectedItem}
          items={filteredItems}
          isLiked={userLikes.includes(selectedItem.id)}
          onLike={() => handleLike(selectedItem.id)}
          onClose={() => setSelectedItem(null)}
          onNavigate={setSelectedItem}
        />
      )}
    </div>
  );
};

export default TradingGallery;
