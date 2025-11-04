import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Upload, FileText } from "lucide-react";
import { toast } from "sonner";
import { useTrades } from "@/hooks/useTrades";
import { parse } from "date-fns";

export const CSVImport = () => {
  const [file, setFile] = useState<File | null>(null);
  const { createTrade } = useTrades();
  const [isImporting, setIsImporting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const parseCSV = (text: string): any[] => {
    const lines = text.split("\n").filter(line => line.trim());
    const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
    
    return lines.slice(1).map(line => {
      const values = line.split(",");
      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = values[index]?.trim();
      });
      return row;
    });
  };

  const handleImport = async () => {
    if (!file) {
      toast.error("Please select a CSV file");
      return;
    }

    setIsImporting(true);

    try {
      const text = await file.text();
      const rows = parseCSV(text);

      let imported = 0;
      let failed = 0;

      for (const row of rows) {
        try {
          // Map CSV columns to trade fields
          // Expected format: entry_date, entry_time, exit_date, exit_time, instrument, entry_price, exit_price, position_size, position_type, stop_loss, target, fees
          const tradeData: any = {
            entry_date: row.entry_date || row.date || new Date().toISOString().split("T")[0],
            instrument: row.instrument || row.symbol || "UNKNOWN",
            entry_price: parseFloat(row.entry_price || row.entry || "0"),
            position_size: parseFloat(row.position_size || row.size || row.quantity || "0"),
            position_type: (row.position_type || row.type || "long").toLowerCase(),
          };

          // Optional fields
          if (row.entry_time) tradeData.entry_time = row.entry_time;
          if (row.exit_date) tradeData.exit_date = row.exit_date;
          if (row.exit_time) tradeData.exit_time = row.exit_time;
          if (row.exit_price) tradeData.exit_price = parseFloat(row.exit_price);
          if (row.stop_loss) tradeData.stop_loss = parseFloat(row.stop_loss);
          if (row.target) tradeData.target = parseFloat(row.target);
          if (row.fees) tradeData.fees = parseFloat(row.fees);
          if (row.notes) tradeData.notes = row.notes;
          if (row.strategy) tradeData.strategy_tag = row.strategy;
          if (row.session) tradeData.session_tag = row.session;

          await createTrade.mutateAsync(tradeData);
          imported++;
        } catch (error) {
          console.error("Failed to import row:", row, error);
          failed++;
        }
      }

      toast.success(`Import complete! ${imported} trades imported, ${failed} failed`);
      setFile(null);
    } catch (error) {
      console.error("CSV import error:", error);
      toast.error("Failed to import CSV file");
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
            accept=".csv"
            onChange={handleFileChange}
            className="cursor-pointer"
          />
          {file && (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              {file.name}
            </div>
          )}
        </div>

        <div className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
          <p className="font-semibold mb-2">Expected CSV Format:</p>
          <code className="text-xs">
            entry_date, instrument, entry_price, position_size, position_type, exit_date (optional), exit_price (optional), stop_loss (optional), target (optional), fees (optional)
          </code>
        </div>

        <Button onClick={handleImport} disabled={!file || isImporting} className="w-full">
          {isImporting ? "Importing..." : "Import Trades"}
        </Button>
      </div>
    </Card>
  );
};
