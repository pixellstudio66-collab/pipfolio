import { useState } from "react";
import { Plus, Grid3x3, List, Search, Star, FolderPlus, ArrowLeft, Download } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StrategyUploadZone } from "@/components/StrategyUploadZone";
import { StrategyCard } from "@/components/StrategyCard";
import { StrategyDialog } from "@/components/StrategyDialog";
import { StrategyFullscreenViewer } from "@/components/StrategyFullscreenViewer";
import { FolderCard } from "@/components/FolderCard";
import { FolderDialog } from "@/components/FolderDialog";
import { useStrategies, Strategy } from "@/hooks/useStrategies";
import { useFolders, Folder } from "@/hooks/useFolders";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { downloadAllFiles } from "@/utils/downloadAll";

export default function StrategyVault() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showDialog, setShowDialog] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState<Strategy | null>(null);
  const [showFolderDialog, setShowFolderDialog] = useState(false);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [viewingStrategy, setViewingStrategy] = useState<Strategy | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState("");

  const { strategies, isLoading, createStrategy, updateStrategy, deleteStrategy } = useStrategies();
  const { toast } = useToast();
  const { folders, createFolder, updateFolder, deleteFolder } = useFolders();

  const currentFolder = folders.find((f) => f.id === currentFolderId);

  const filteredStrategies = strategies.filter((strategy) => {
    const matchesSearch = strategy.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      strategy.content?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === "all" || strategy.type === selectedType;
    const matchesCategory = selectedCategory === "all" || strategy.category === selectedCategory;
    const matchesFolder = currentFolderId ? strategy.folder_id === currentFolderId : !strategy.folder_id;
    return matchesSearch && matchesType && matchesCategory && matchesFolder;
  });

  const favoriteStrategies = filteredStrategies.filter((s) => s.is_favorite);
  const regularStrategies = filteredStrategies.filter((s) => !s.is_favorite);

  const getStrategyCountInFolder = (folderId: string) => {
    return strategies.filter((s) => s.folder_id === folderId).length;
  };

  const handleCreateNote = () => {
    setEditingStrategy(null);
    setShowDialog(true);
  };

  const handleEdit = (strategy: Strategy) => {
    setEditingStrategy(strategy);
    setShowDialog(true);
  };

  const handleSave = (data: any) => {
    if (editingStrategy) {
      updateStrategy.mutate({ id: editingStrategy.id, updates: data });
    } else {
      createStrategy.mutate({ ...data, folder_id: currentFolderId });
    }
  };

  const handleFavorite = (id: string, isFavorite: boolean) => {
    updateStrategy.mutate({ id, updates: { is_favorite: isFavorite } });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this strategy?")) {
      deleteStrategy.mutate(id);
    }
  };

  const handleCreateFolder = () => {
    setEditingFolder(null);
    setShowFolderDialog(true);
  };

  const handleEditFolder = (folder: Folder) => {
    setEditingFolder(folder);
    setShowFolderDialog(true);
  };

  const handleSaveFolder = (data: { name: string; description?: string; color: string }) => {
    if (editingFolder) {
      updateFolder.mutate({ id: editingFolder.id, updates: data });
    } else {
      createFolder.mutate(data);
    }
  };

  const handleDeleteFolder = (id: string) => {
    if (confirm("Are you sure you want to delete this folder? Strategies inside will be moved to the root.")) {
      deleteFolder.mutate(id);
      if (currentFolderId === id) {
        setCurrentFolderId(null);
      }
    }
  };

  const handleViewStrategy = (strategy: Strategy) => {
    setViewingStrategy(strategy);
  };

  const categories = Array.from(new Set(strategies.map((s) => s.category).filter(Boolean)));

  const handleDownloadAll = async () => {
    const downloadable = filteredStrategies.filter((s) => s.file_url);
    if (downloadable.length === 0) {
      toast({ title: "Nothing to download", description: "No files found to download.", variant: "destructive" });
      return;
    }
    setIsDownloading(true);
    const items = downloadable.map((s) => ({ title: s.title, file_url: s.file_url, bucket: "strategy-files" }));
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

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            {currentFolderId && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrentFolderId(null)}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
            )}
            <div>
              <h1 className="text-3xl font-bold">
                {currentFolder ? currentFolder.name : "Strategy Vault"}
              </h1>
              <p className="text-muted-foreground">
                {currentFolder
                  ? currentFolder.description || "Folder contents"
                  : "Organize your trading strategies, notes, and ideas"}
              </p>
            </div>
          </div>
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
          {!currentFolderId && (
            <Button variant="outline" onClick={handleCreateFolder} className="gap-2">
              <FolderPlus className="w-4 h-4" />
              New Folder
            </Button>
          )}
          <Button onClick={handleCreateNote} className="gap-2">
            <Plus className="w-4 h-4" />
            New Note
          </Button>
        </div>
      </div>

      <StrategyUploadZone onUploadComplete={() => {}} folderId={currentFolderId} />

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search strategies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="note">Notes</SelectItem>
            <SelectItem value="image">Images</SelectItem>
            <SelectItem value="pdf">PDFs</SelectItem>
          </SelectContent>
        </Select>

        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat!}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex gap-2">
          <Button
            variant={viewMode === "grid" ? "default" : "outline"}
            size="icon"
            onClick={() => setViewMode("grid")}
          >
            <Grid3x3 className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "outline"}
            size="icon"
            onClick={() => setViewMode("list")}
          >
            <List className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading strategies...</div>
      ) : (
        <div className="space-y-6">
          {/* Folders (only show in root) */}
          {!currentFolderId && folders.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Folders</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {folders.map((folder) => (
                  <FolderCard
                    key={folder.id}
                    folder={folder}
                    strategyCount={getStrategyCountInFolder(folder.id)}
                    onClick={() => setCurrentFolderId(folder.id)}
                    onEdit={() => handleEditFolder(folder)}
                    onDelete={() => handleDeleteFolder(folder.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {favoriteStrategies.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                <h2 className="text-xl font-semibold">Favorites</h2>
              </div>
              <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-2"}>
                {favoriteStrategies.map((strategy) => (
                  <StrategyCard
                    key={strategy.id}
                    strategy={strategy}
                    onFavorite={handleFavorite}
                    onDelete={handleDelete}
                    onEdit={handleEdit}
                    onView={handleViewStrategy}
                  />
                ))}
              </div>
            </div>
          )}

          {regularStrategies.length > 0 && (
            <div className="space-y-4">
              {(favoriteStrategies.length > 0 || (!currentFolderId && folders.length > 0)) && (
                <h2 className="text-xl font-semibold">
                  {currentFolderId ? "Strategies" : "All Strategies"}
                </h2>
              )}
              <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-2"}>
                {regularStrategies.map((strategy) => (
                  <StrategyCard
                    key={strategy.id}
                    strategy={strategy}
                    onFavorite={handleFavorite}
                    onDelete={handleDelete}
                    onEdit={handleEdit}
                    onView={handleViewStrategy}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredStrategies.length === 0 && (currentFolderId || folders.length === 0) && (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground">
                {currentFolderId
                  ? "This folder is empty. Upload files or create a new note."
                  : "No strategies found. Upload files or create a new note to get started."}
              </p>
            </Card>
          )}
        </div>
      )}

      <StrategyDialog
        open={showDialog}
        onClose={() => setShowDialog(false)}
        onSave={handleSave}
        strategy={editingStrategy}
      />

      <FolderDialog
        open={showFolderDialog}
        onClose={() => setShowFolderDialog(false)}
        onSave={handleSaveFolder}
        folder={editingFolder}
      />

      <StrategyFullscreenViewer
        strategy={viewingStrategy}
        strategies={filteredStrategies}
        open={!!viewingStrategy}
        onClose={() => setViewingStrategy(null)}
        onNavigate={setViewingStrategy}
        onFavorite={handleFavorite}
      />
    </div>
  );
}
