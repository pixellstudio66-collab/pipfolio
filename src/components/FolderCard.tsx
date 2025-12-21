import { Folder as FolderIcon, MoreVertical, Edit, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Folder } from "@/hooks/useFolders";

interface FolderCardProps {
  folder: Folder;
  strategyCount: number;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function FolderCard({ folder, strategyCount, onClick, onEdit, onDelete }: FolderCardProps) {
  return (
    <Card
      className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-primary/50"
      style={{ borderLeftColor: folder.color, borderLeftWidth: "4px" }}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className="p-2 rounded-lg"
              style={{ backgroundColor: `${folder.color}20` }}
            >
              <FolderIcon className="w-5 h-5" style={{ color: folder.color }} />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold truncate">{folder.name}</h3>
              <p className="text-sm text-muted-foreground">
                {strategyCount} {strategyCount === 1 ? "strategy" : "strategies"}
              </p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(); }}>
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {folder.description && (
          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
            {folder.description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
