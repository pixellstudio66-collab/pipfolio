import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Upload, FileText, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useTrades } from "@/hooks/useTrades";
import { z } from "zod";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_ROWS = 5000;

const tradeSchema = z.object({
  entry_date: z.string().min(1, "entry_date is required"),
  instrument: z.string().trim().min(1, "instrument is required").max(32),
  entry_price: z.number().finite().positive("entry_price must be > 0"),
  position_size: z.number().finite().positive("position_size must be > 0"),
  position_type: z.enum(["long", "short"]).optional(),
  entry_time: z.string().optional(),
  exit_date: z.string().optional(),
  exit_time: z.string().optional(),
  exit_price: z.number().finite().positive().optional(),
  stop_loss: z.number().finite().positive().optional(),
  target: z.number().finite().positive().optional(),
  fees: z.number().finite().min(0).optional(),
  notes: z.string().max(2000).optional(),
  strategy_tag: z.string().max(64).optional(),
  session_tag: z.string().max(32).optional(),
});

// RFC 4180-lite CSV parser (handles quoted fields with commas & escaped quotes).
const parseCSV = (text: string): Record<string, string>[] => {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") { cur.push(field); field = ""; }
      else if (c === "\n") { cur.push(field); rows.push(cur); cur = []; field = ""; }
      else if (c === "\r") { /* skip */ }
      else field += c;
    }
  }
  if (field.length || cur.length) { cur.push(field); rows.push(cur); }
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1)
    .filter((r) => r.some((v) => v.trim() !== ""))
    .map((r) => {
      const o: Record<string, string> = {};
      headers.forEach((h, i) => { o[h] = (r[i] ?? "").trim(); });
      return o;
    });
};

const num = (v: string | undefined): number | undefined => {
  if (v === undefined || v === "") return undefined;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : undefined;
};

export const CSVImport = () => {
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const { createTrade } = useTrades();
  const [isImporting, setIsImporting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrors([]);
    const f = e.target.files?.[0] ?? null;
    if (!f) return setFile(null);
    if (!/\.csv$/i.test(f.name)) {
      toast.error("Only .csv files are supported");
      return;
    }
    if (f.size > MAX_FILE_SIZE) {
      toast.error("File too large (max 5 MB)");
      return;
    }
    setFile(f);
  };

  const handleImport = async () => {
    if (!file) return toast.error("Please select a CSV file");
    setIsImporting(true);
    setErrors([]);
    const rowErrors: string[] = [];
    let imported = 0;

    try {
      const text = await file.text();
      const rows = parseCSV(text);

      if (rows.length === 0) {
        toast.error("CSV appears to be empty");
        return;
      }
      if (rows.length > MAX_ROWS) {
        toast.error(`Too many rows (${rows.length}). Max ${MAX_ROWS} per import.`);
        return;
      }

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const raw = {
          entry_date: row.entry_date || row.date,
          instrument: row.instrument || row.symbol,
          entry_price: num(row.entry_price || row.entry),
          position_size: num(row.position_size || row.size || row.quantity),
          position_type: (row.position_type || row.type || "").toLowerCase() || undefined,
          entry_time: row.entry_time || undefined,
          exit_date: row.exit_date || undefined,
          exit_time: row.exit_time || undefined,
          exit_price: num(row.exit_price),
          stop_loss: num(row.stop_loss),
          target: num(row.target),
          fees: num(row.fees),
          notes: row.notes || undefined,
          strategy_tag: row.strategy || row.strategy_tag || undefined,
          session_tag: row.session || row.session_tag || undefined,
        };

        const parsed = tradeSchema.safeParse(raw);
        if (!parsed.success) {
          const msg = parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ");
          rowErrors.push(`Row ${i + 2}: ${msg}`);
          continue;
        }

        try {
          await createTrade.mutateAsync(parsed.data as any);
          imported++;
        } catch (err: any) {
          rowErrors.push(`Row ${i + 2}: ${err?.message || "insert failed"}`);
        }
      }

      if (imported > 0) toast.success(`Imported ${imported} trade${imported === 1 ? "" : "s"}`);
      if (rowErrors.length > 0) {
        toast.error(`${rowErrors.length} row${rowErrors.length === 1 ? "" : "s"} skipped — see details below`);
        setErrors(rowErrors.slice(0, 25));
      }
      if (imported > 0 && rowErrors.length === 0) setFile(null);
    } catch (error: any) {
      console.error("CSV import error:", error);
      toast.error(error?.message || "Failed to import CSV file");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Upload className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Import Trades from CSV</h3>
      </div>

      <div className="space-y-4">
        <div>
          <Label>Select CSV File</Label>
          <Input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="cursor-pointer"
          />
          {file && (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              {file.name} · {(file.size / 1024).toFixed(1)} KB
            </div>
          )}
        </div>

        <div className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
          <p className="font-semibold mb-2">Expected columns (header row required):</p>
          <code className="text-xs block leading-relaxed">
            entry_date, instrument, entry_price, position_size, position_type<br />
            optional: entry_time, exit_date, exit_time, exit_price, stop_loss, target, fees, strategy, session, notes
          </code>
          <p className="text-xs mt-2 opacity-80">Max 5 MB · Max {MAX_ROWS.toLocaleString()} rows per import.</p>
        </div>

        {errors.length > 0 && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs">
            <div className="flex items-center gap-1.5 mb-2 text-destructive font-semibold">
              <AlertCircle className="w-3.5 h-3.5" /> Skipped rows
            </div>
            <ul className="space-y-1 max-h-40 overflow-y-auto">
              {errors.map((e, i) => (<li key={i} className="text-muted-foreground">{e}</li>))}
            </ul>
          </div>
        )}

        <Button onClick={handleImport} disabled={!file || isImporting} className="w-full">
          {isImporting ? "Importing..." : "Import Trades"}
        </Button>
      </div>
    </Card>
  );
};
