import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Copy, Trash2, EyeOff, Eye, Link2 } from "lucide-react";
import { toast } from "sonner";
import { useShareLinks, shareUrl } from "@/hooks/useShareLinks";

const Inner = () => {
  const { isCollapsed, isMobile } = useSidebarState();
  const { links, isLoading, error, updateLink, deleteLink } = useShareLinks();
  const ml = isMobile ? 0 : isCollapsed ? 64 : 260;

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: ml }} className="transition-all duration-300 p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-5">
          <header>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Sharing</h1>
            <p className="text-sm text-muted-foreground">Every link you've created, with full control over privacy.</p>
          </header>

          {isLoading ? (
            <Skeleton className="h-56 w-full" />
          ) : error ? (
            <Card className="p-8 text-center text-sm text-destructive">Couldn't load your share links.</Card>
          ) : links.length === 0 ? (
            <Card className="p-10 text-center space-y-2">
              <Link2 className="w-6 h-6 mx-auto text-muted-foreground" />
              <p className="text-sm font-medium">No share links yet</p>
              <p className="text-xs text-muted-foreground">Use the Share button on your dashboard, calendar, equity curve or any trade.</p>
            </Card>
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full text-sm min-w-[720px]">
                <thead className="text-xs text-muted-foreground border-b border-border/60">
                  <tr>
                    {["Resource", "Created", "Views", "Permission", "Expires", "Status", ""].map(h => (
                      <th key={h} className="text-left font-medium px-4 py-2.5">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {links.map(l => (
                    <tr key={l.id} className="border-b border-border/30 last:border-0">
                      <td className="px-4 py-3 capitalize font-medium">{l.title || l.resource_type}</td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(l.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3 tabular-nums">{l.views_count}</td>
                      <td className="px-4 py-3 capitalize text-muted-foreground">{l.permission}</td>
                      <td className="px-4 py-3 text-muted-foreground">{l.expires_at ? new Date(l.expires_at).toLocaleDateString() : "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${
                          l.revoked ? "border-red-500/30 text-red-400 bg-red-500/10"
                          : "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"}`}>
                          {l.revoked ? "Revoked" : l.visibility === "private" ? "Private" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button size="icon" variant="ghost" title="Copy link"
                            onClick={() => { navigator.clipboard.writeText(shareUrl(l)); toast.success("Link copied"); }}>
                            <Copy className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" title={l.revoked ? "Re-enable" : "Revoke"}
                            onClick={() => updateLink.mutate({ id: l.id, revoked: !l.revoked })}>
                            {l.revoked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </Button>
                          <Button size="icon" variant="ghost" title="Delete" onClick={() => deleteLink.mutate(l.id)}>
                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default function ShareCenter() {
  return <SidebarStateProvider><Inner /></SidebarStateProvider>;
}
