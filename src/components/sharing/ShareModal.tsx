import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Share2, Copy, Check, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
  useShareLinks, shareUrl,
  type ShareResourceType, type ShareSettings, type ShareVisibility, type SharePermission,
} from "@/hooks/useShareLinks";

interface Props {
  resourceType: ShareResourceType;
  resourceId?: string | null;
  defaultTitle?: string;
  /** Render your own trigger instead of the default button. */
  trigger?: React.ReactNode;
}

const TOGGLES: { key: keyof ShareSettings; label: string; hint: string; only?: ShareResourceType[] }[] = [
  { key: "showPnl", label: "Show P&L", hint: "Reveal dollar results and prices" },
  { key: "percentOnly", label: "Percentages only", hint: "Show returns as % instead of $" },
  { key: "showBalance", label: "Show account balance", hint: "Include your starting balance" },
  { key: "showDrawdown", label: "Show drawdown", hint: "Include the drawdown band", only: ["equity", "dashboard", "analytics"] },
  { key: "showTradeCount", label: "Show trade counts", hint: "Number of trades per day" },
  { key: "showStrategies", label: "Show strategies", hint: "Strategy and market-condition tags" },
  { key: "showNotes", label: "Show notes", hint: "Your written trade notes" },
  { key: "showDates", label: "Show dates", hint: "Exact calendar dates" },
  { key: "anonymous", label: "Anonymous mode", hint: "Hide your name and account label" },
];

const DEFAULTS: ShareSettings = {
  showPnl: true, showTradeCount: true, showDates: true, showDrawdown: true,
  showBalance: false, showStrategies: false, showNotes: false, anonymous: false, percentOnly: false,
};

/** Universal share configurator — privacy first, one secure link per configuration. */
export const ShareModal = ({ resourceType, resourceId, defaultTitle, trigger }: Props) => {
  const { createLink } = useShareLinks();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<ShareSettings>(DEFAULTS);
  const [visibility, setVisibility] = useState<ShareVisibility>("link");
  const [permission, setPermission] = useState<SharePermission>("viewer");
  const [password, setPassword] = useState("");
  const [expires, setExpires] = useState("");
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const toggles = TOGGLES.filter(t => !t.only || t.only.includes(resourceType));

  const generate = async () => {
    const link = await createLink.mutateAsync({
      resource_type: resourceType,
      resource_id: resourceId ?? null,
      title: defaultTitle ?? null,
      settings,
      visibility,
      permission,
      password: password || undefined,
      expires_at: expires ? new Date(expires).toISOString() : null,
    });
    setUrl(shareUrl(link));
    toast.success("Share link created");
  };

  const copy = async () => {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setUrl(null); setCopied(false); } }}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm" className="gap-2">
            <Share2 className="w-3.5 h-3.5" /> Share
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="capitalize">Share {resourceType}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Who can open it</Label>
              <Select value={visibility} onValueChange={v => setVisibility(v as ShareVisibility)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private (only me)</SelectItem>
                  <SelectItem value="link">Anyone with the link</SelectItem>
                  <SelectItem value="public">Public</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Permission</Label>
              <Select value={permission} onValueChange={v => setPermission(v as SharePermission)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="commenter">Commenter</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-xl border border-border/60 divide-y divide-border/40">
            {toggles.map(t => (
              <div key={t.key} className="flex items-center justify-between gap-4 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{t.label}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{t.hint}</p>
                </div>
                <Switch
                  checked={!!settings[t.key]}
                  onCheckedChange={c => setSettings(s => ({ ...s, [t.key]: c }))}
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Password (optional)</Label>
              <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Leave empty for none" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Expires (optional)</Label>
              <Input type="date" value={expires} onChange={e => setExpires(e.target.value)} />
            </div>
          </div>

          {url ? (
            <div className="space-y-2">
              <Label className="text-xs">Your secure link</Label>
              <div className="flex gap-2">
                <Input readOnly value={url} className="font-mono text-xs" onFocus={e => e.currentTarget.select()} />
                <Button size="icon" variant="outline" onClick={copy}>
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </Button>
                <Button size="icon" variant="outline" asChild>
                  <a href={url} target="_blank" rel="noreferrer"><ExternalLink className="w-4 h-4" /></a>
                </Button>
              </div>
              {visibility === "private" && (
                <p className="text-[11px] text-amber-400">This link is private — switch to "Anyone with the link" for others to open it.</p>
              )}
            </div>
          ) : (
            <Button onClick={generate} disabled={createLink.isPending} className="w-full">
              {createLink.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Generate secure link"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
