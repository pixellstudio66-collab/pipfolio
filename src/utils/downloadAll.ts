import { supabase } from "@/integrations/supabase/client";

interface DownloadableItem {
  title: string;
  file_url: string | null;
  bucket: string;
}

async function getSignedUrl(bucket: string, filePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(filePath, 3600);
  if (error) throw error;
  return data.signedUrl;
}

async function downloadSingleFile(url: string, filename: string): Promise<void> {
  const response = await fetch(url);
  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(blobUrl);
}

export async function downloadAllFiles(
  items: DownloadableItem[],
  onProgress?: (current: number, total: number) => void
): Promise<{ success: number; failed: number }> {
  const downloadable = items.filter((item) => item.file_url);
  let success = 0;
  let failed = 0;

  for (let i = 0; i < downloadable.length; i++) {
    const item = downloadable[i];
    onProgress?.(i + 1, downloadable.length);

    try {
      const signedUrl = await getSignedUrl(item.bucket, item.file_url!);
      const ext = item.file_url!.split(".").pop() || "file";
      const safeName = item.title.replace(/[^a-zA-Z0-9_\-. ]/g, "_");
      await downloadSingleFile(signedUrl, `${safeName}.${ext}`);
      success++;
      // Small delay between downloads to avoid browser blocking
      if (i < downloadable.length - 1) {
        await new Promise((r) => setTimeout(r, 500));
      }
    } catch (err) {
      console.error(`Failed to download ${item.title}:`, err);
      failed++;
    }
  }

  return { success, failed };
}
