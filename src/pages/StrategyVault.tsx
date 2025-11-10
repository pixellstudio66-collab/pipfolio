import { useState } from "react";
import { Plus, Grid3x3, List, Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StrategyUploadZone } from "@/components/StrategyUploadZone";
import { StrategyCard } from "@/components/StrategyCard";
import { StrategyDialog } from "@/components/StrategyDialog";
import { useStrategies, Strategy } from "@/hooks/useStrategies";
import { Card } from "@/components/ui/card";

export default function StrategyVault() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showDialog, setShowDialog] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState<Strategy | null>(null);

  const { strategies, isLoading, createStrategy, updateStrategy, deleteStrategy } = useStrategies();

  const filteredStrategies = strategies.filter((strategy) => {
    const matchesSearch = strategy.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      strategy.content?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === "all" || strategy.type === selectedType;
    const matchesCategory = selectedCategory === "all" || strategy.category === selectedCategory;
    return matchesSearch && matchesType && matchesCategory;
  });

  const favoriteStrategies = filteredStrategies.filter((s) => s.is_favorite);
  const regularStrategies = filteredStrategies.filter((s) => !s.is_favorite);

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
      createStrategy.mutate(data);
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

  const categories = Array.from(new Set(strategies.map((s) => s.category).filter(Boolean)));

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Strategy Vault</h1>
          <p className="text-muted-foreground">
            Organize your trading strategies, notes, and ideas
          </p>
        </div>
        <Button onClick={handleCreateNote} className="gap-2">
          <Plus className="w-4 h-4" />
          New Note
        </Button>
      </div>

      <StrategyUploadZone onUploadComplete={() => {}} />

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
                  />
                ))}
              </div>
            </div>
          )}

          {regularStrategies.length > 0 && (
            <div className="space-y-4">
              {favoriteStrategies.length > 0 && (
                <h2 className="text-xl font-semibold">All Strategies</h2>
              )}
              <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-2"}>
                {regularStrategies.map((strategy) => (
                  <StrategyCard
                    key={strategy.id}
                    strategy={strategy}
                    onFavorite={handleFavorite}
                    onDelete={handleDelete}
                    onEdit={handleEdit}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredStrategies.length === 0 && (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground">
                No strategies found. Upload files or create a new note to get started.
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
    </div>
  );
}
