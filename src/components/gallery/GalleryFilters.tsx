import { motion } from "framer-motion";
import { Search, SlidersHorizontal, Grid3X3, List, Lock, Globe } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const FILTER_TAGS = [
  "All",
  "BTC",
  "ETH",
  "Setup",
  "Strategy",
  "Profit",
  "Loss",
  "Motivation",
  "Chart",
  "Analysis",
];

interface GalleryFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedTag: string;
  onTagChange: (tag: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
  privacyFilter: "all" | "public" | "private";
  onPrivacyFilterChange: (filter: "all" | "public" | "private") => void;
}

export function GalleryFilters({
  searchQuery,
  onSearchChange,
  selectedTag,
  onTagChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  privacyFilter,
  onPrivacyFilterChange,
}: GalleryFiltersProps) {
  return (
    <div className="space-y-4">
      {/* Search and Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search Bar */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title or tag..."
            className="pl-10"
          />
        </div>

        {/* Sort Dropdown */}
        <Select value={sortBy} onValueChange={onSortChange}>
          <SelectTrigger className="w-full sm:w-40">
            <SlidersHorizontal className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="oldest">Oldest</SelectItem>
            <SelectItem value="most-liked">Most Liked</SelectItem>
            <SelectItem value="most-viewed">Most Viewed</SelectItem>
          </SelectContent>
        </Select>

        {/* Privacy Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              {privacyFilter === "all" && <Globe className="w-4 h-4" />}
              {privacyFilter === "public" && <Globe className="w-4 h-4" />}
              {privacyFilter === "private" && <Lock className="w-4 h-4" />}
              {privacyFilter === "all" ? "All" : privacyFilter === "public" ? "Public" : "Private"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => onPrivacyFilterChange("all")}>
              <Globe className="w-4 h-4 mr-2" />
              All
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onPrivacyFilterChange("public")}>
              <Globe className="w-4 h-4 mr-2" />
              Public Only
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onPrivacyFilterChange("private")}>
              <Lock className="w-4 h-4 mr-2" />
              Private Only
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* View Mode Toggle */}
        <div className="flex gap-1 border border-border rounded-lg p-1">
          <Button
            variant={viewMode === "grid" ? "default" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => onViewModeChange("grid")}
          >
            <Grid3X3 className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => onViewModeChange("list")}
          >
            <List className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Tag Chips */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TAGS.map((tag) => (
          <motion.div key={tag} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Badge
              variant={selectedTag === tag ? "default" : "outline"}
              className="cursor-pointer px-3 py-1 transition-all"
              onClick={() => onTagChange(tag)}
            >
              {tag}
            </Badge>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
