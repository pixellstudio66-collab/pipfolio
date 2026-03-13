import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, Monitor, Trash2, CheckCircle2, AlertCircle, Loader2, Plus, Server } from "lucide-react";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { useSidebarState } from "@/hooks/useSidebarState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface BrokerAccount {
  id: string;
  account_name: string;
  broker_name: string | null;
  platform: string;
  account_type: string;
  is_active: boolean;
  last_sync_at: string | null;
  total_trades_imported: number;
  created_at: string;
}

export default function TradeImporter() {
  const { isCollapsed } = useSidebarState();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ success: boolean; message: string } | null>(null);
  const [platform, setPlatform] = useState("mt5");
  const [accountName, setAccountName] = useState("");
  const [brokerName, setBrokerName] = useState("");
  const [showNewAccount, setShowNewAccount] = useState(false);

  const { data: accounts = [], isLoading: accountsLoading } = useQuery<BrokerAccount[]>({
    queryKey: ["broker-accounts"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("broker_accounts")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.html') && !file.name.endsWith('.htm')) {
      toast.error("Please upload an HTML file exported from MT4/MT5");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large. Max 10MB.");
      return;
    }

    const name = accountName.trim() || `${brokerName || platform.toUpperCase()} Account`;

    setIsUploading(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("platform", platform);
      formData.append("account_name", name);
      if (brokerName) formData.append("broker_name", brokerName);

      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/parse-mt-report`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to parse report");
      }

      setUploadResult({
        success: true,
        message: `Successfully imported ${result.trades_imported} trades from ${result.account_name}`,
      });
      toast.success(`${result.trades_imported} trades imported!`);
      queryClient.invalidateQueries({ queryKey: ["broker-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["trades"] });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed";
      setUploadResult({ success: false, message });
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  }, [platform, accountName, brokerName, queryClient]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const deleteAccount = async (id: string) => {
    const { error } = await (supabase as any)
      .from("broker_accounts")
      .delete()
      .eq("id", id);
    if (error) {
      toast.error("Failed to delete account");
    } else {
      toast.success("Account deleted");
      queryClient.invalidateQueries({ queryKey: ["broker-accounts"] });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main
        className="transition-all duration-300 ease-in-out min-h-screen"
        style={{ marginLeft: isCollapsed ? 64 : 256 }}
      >
        <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
          {/* Header */}
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-2xl font-bold tracking-tight">Trade Importer</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Import trades from MetaTrader 4/5 HTML reports
            </p>
          </motion.div>

          {/* Upload Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="notion-card-elevated p-6 space-y-5"
          >
            <div className="flex items-center gap-2 mb-1">
              <Upload className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Upload Report</h2>
            </div>

            {/* Platform & Account Settings */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Platform</label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mt4">MetaTrader 4</SelectItem>
                    <SelectItem value="mt5">MetaTrader 5</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Account Name</label>
                <Input
                  placeholder="e.g. IC Markets Live"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Broker Name</label>
                <Input
                  placeholder="e.g. IC Markets"
                  value={brokerName}
                  onChange={(e) => setBrokerName(e.target.value)}
                />
              </div>
            </div>

            {/* Drop Zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer ${
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-border/40 hover:border-primary/40 hover:bg-muted/20"
              }`}
              onClick={() => document.getElementById("file-input")?.click()}
            >
              <input
                id="file-input"
                type="file"
                accept=".html,.htm"
                className="hidden"
                onChange={handleFileInput}
              />
              
              {isUploading ? (
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                  <p className="text-sm text-muted-foreground">Parsing trades...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <FileText className="w-7 h-7 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Drop your MT4/MT5 HTML report here</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      or click to browse • HTML format only
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Result */}
            <AnimatePresence>
              {uploadResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-center gap-3 p-4 rounded-lg border ${
                    uploadResult.success
                      ? "bg-success/8 border-success/20 text-success"
                      : "bg-destructive/8 border-destructive/20 text-destructive"
                  }`}
                >
                  {uploadResult.success ? (
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  )}
                  <p className="text-sm">{uploadResult.message}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Instructions */}
            <div className="p-4 rounded-lg bg-muted/20 border border-border/20">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">How to export</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-muted-foreground">
                <div>
                  <p className="font-medium text-foreground mb-1">MetaTrader 4</p>
                  <ol className="list-decimal list-inside space-y-0.5">
                    <li>Open Account History tab</li>
                    <li>Right-click → All History</li>
                    <li>Right-click → Save as Report</li>
                    <li>Save as HTML file</li>
                  </ol>
                </div>
                <div>
                  <p className="font-medium text-foreground mb-1">MetaTrader 5</p>
                  <ol className="list-decimal list-inside space-y-0.5">
                    <li>Go to History tab</li>
                    <li>Right-click → All History</li>
                    <li>Right-click → Report → HTML</li>
                    <li>Set language to English</li>
                  </ol>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Linked Accounts */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="notion-card-elevated p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Linked Accounts</h2>
              </div>
              <span className="text-xs text-muted-foreground">{accounts.length} account(s)</span>
            </div>

            {accountsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : accounts.length === 0 ? (
              <div className="text-center py-8">
                <Monitor className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No accounts linked yet</p>
                <p className="text-xs text-muted-foreground/60">Upload a trade report to create one</p>
              </div>
            ) : (
              <div className="space-y-3">
                {accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/10 border border-border/20 hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${account.is_active ? "bg-success" : "bg-muted-foreground/30"}`} />
                      <div>
                        <p className="text-sm font-medium">{account.account_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {account.platform.toUpperCase()} • {account.broker_name || "Unknown Broker"} • {account.total_trades_imported} trades
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {account.last_sync_at && (
                        <span className="text-[10px] text-muted-foreground">
                          Last: {new Date(account.last_sync_at).toLocaleDateString()}
                        </span>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => deleteAccount(account.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
