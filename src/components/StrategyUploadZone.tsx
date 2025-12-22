import { useState } from "react";
import { Upload, FileText, Image as ImageIcon, FileType, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useStrategies } from "@/hooks/useStrategies";

interface StrategyUploadZoneProps {
  onUploadComplete: () => void;
  folderId?: string | null;
}

export function StrategyUploadZone({ onUploadComplete, folderId }: StrategyUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const { uploadFile, createStrategy } = useStrategies();
  const { toast } = useToast();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    await processFiles(files);
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    await processFiles(files);
  };

  const processFiles = async (files: File[]) => {
    for (const file of files) {
      try {
        // Check file size - 100MB limit for videos, 10MB for others
        const maxSize = file.type.startsWith("video/") ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
        if (file.size > maxSize) {
          const maxSizeMB = maxSize / (1024 * 1024);
          toast({
            title: "File Too Large",
            description: `${file.name} exceeds ${maxSizeMB}MB limit`,
            variant: "destructive",
          });
          continue;
        }

        const fileUrl = await uploadFile(file);
        
        let type: "image" | "pdf" | "note" | "video" = "note";
        if (file.type.startsWith("image/")) {
          type = "image";
        } else if (file.type.startsWith("video/")) {
          type = "video";
        } else if (file.type === "application/pdf") {
          type = "pdf";
        }

        await createStrategy.mutateAsync({
          title: file.name,
          type,
          file_url: fileUrl,
          thumbnail_url: type === "image" ? fileUrl : undefined,
          folder_id: folderId,
        });

        onUploadComplete();
      } catch (error) {
        toast({
          title: "Upload Failed",
          description: `Failed to upload ${file.name}`,
          variant: "destructive",
        });
      }
    }
  };

  return (
    <Card
      className={`border-2 border-dashed transition-colors ${
        isDragging ? "border-primary bg-primary/5" : "border-muted"
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="p-8 text-center space-y-4">
        <div className="flex justify-center gap-4">
          <div className="p-3 bg-primary/10 rounded-lg">
            <ImageIcon className="w-6 h-6 text-primary" />
          </div>
          <div className="p-3 bg-accent/10 rounded-lg">
            <Video className="w-6 h-6 text-accent" />
          </div>
          <div className="p-3 bg-secondary/10 rounded-lg">
            <FileType className="w-6 h-6 text-secondary-foreground" />
          </div>
          <div className="p-3 bg-muted rounded-lg">
            <FileText className="w-6 h-6 text-muted-foreground" />
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold mb-2">Upload Your Strategies</h3>
          <p className="text-sm text-muted-foreground">
            Drag and drop images, videos, PDFs, or click to browse
          </p>
        </div>

        <div>
          <input
            type="file"
            id="file-upload"
            className="hidden"
            accept="image/*,video/*,.pdf"
            multiple
            onChange={handleFileInput}
          />
          <label htmlFor="file-upload">
            <Button variant="outline" className="gap-2" asChild>
              <span>
                <Upload className="w-4 h-4" />
                Choose Files
              </span>
            </Button>
          </label>
        </div>

        <p className="text-xs text-muted-foreground">
          Supports: JPG, PNG, MP4, MOV, WebM, PDF (Videos up to 100MB, others 10MB)
        </p>
      </div>
    </Card>
  );
}
