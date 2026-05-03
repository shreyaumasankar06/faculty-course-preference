import { useState } from "react";
import { useDeadlines, useSemesters, usePrograms, useCreateDeadline, useDeleteDeadline } from "@/hooks/use-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarClock, Plus, RefreshCw, Trash2, Eye, EyeOff } from "lucide-react";
import { format } from "date-fns";
import { type Deadline } from "@shared/schema";
import { Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminDeadlines() {
  const { toast } = useToast();
  const { data: deadlines = [], refetch: refetchDeadlines } = useDeadlines();
  const { data: semesters = [], refetch: refetchSemesters } = useSemesters();
  const { data: programs = [], refetch: refetchPrograms } = usePrograms();
  const createDeadline = useCreateDeadline();
  const deleteDeadline = useDeleteDeadline();

  const [deadlineName, setDeadlineName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("23:59");
  const [deletingDeadline, setDeletingDeadline] = useState<Deadline | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);


  const handleRefresh = () => {
    // Refresh all dependent data so names/labels stay consistent.
    void Promise.all([refetchDeadlines(), refetchSemesters(), refetchPrograms()]);
  };

  const handleCreateDeadline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;

    const dateTimeString = `${date}T${time}:00`;
    const deadlineDate = new Date(dateTimeString);
    
    if (deadlineDate < new Date()) {
      toast({
        title: "Invalid Deadline",
        description: "Invalid deadline closing time. It cannot be before the current time.",
        variant: "destructive"
      });
      return;
    }

    createDeadline.mutate({
      name: deadlineName,
      deadlineTimestamp: deadlineDate,
      isLocked: false
    }, {
      onSuccess: () => { setDeadlineName(""); setDate(""); }
    });
  };

  const handleDeleteDeadline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingDeadline || !deletePassword) return;
    deleteDeadline.mutate({
      id: deletingDeadline.id,
      adminPassword: deletePassword
    }, {
      onSuccess: () => {
        setDeletingDeadline(null);
        setDeletePassword("");
        setShowDeletePassword(false);
      }
    });
  };
  const handleDownload = async (deadlineId: number, deadlineName: string | null = null) => {
    try {
      const res = await fetch(`/api/preferences/export?deadlineId=${deadlineId}`, {
        credentials: "include",
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.message || "Download failed");
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      const safeName = (deadlineName || `preferences-${deadlineId}`)
        .replace(/[^a-z0-9]/gi, "_")
        .toLowerCase();
      
      a.download = `${safeName}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error(err);
      alert("Download failed");
    }
  };
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-serif font-bold text-foreground">Submission Deadlines</h2>
          <p className="text-muted-foreground mt-1">Control when faculty can submit preferences</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="md:col-span-1 border-none shadow-xl shadow-black/5 rounded-2xl bg-card h-fit">
          <CardHeader className="bg-secondary/30 border-b border-border/50 pb-4">
            <CardTitle className="font-serif flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" /> Create Deadline
            </CardTitle>
            <CardDescription>Set a new timeline for an active semester.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleCreateDeadline} className="space-y-5">
              <div className="space-y-2">
                <Label>Deadline Name</Label>
                <Input placeholder="e.g. Phase 1 Submission" required value={deadlineName} onChange={e => setDeadlineName(e.target.value)} className="rounded-xl border-border bg-background" />
              </div>
              <div className="space-y-2">
                <Label>Closing Date</Label>
                <Input type="date" required value={date} onChange={e => setDate(e.target.value)} className="rounded-xl border-border bg-background" />
              </div>
              <div className="space-y-2">
                <Label>Closing Time</Label>
                <Input type="time" required value={time} onChange={e => setTime(e.target.value)} className="rounded-xl border-border bg-background" />
              </div>
              <Button type="submit" className="w-full rounded-xl mt-4 shadow-md shadow-primary/20 hover:-translate-y-0.5 transition-transform" disabled={createDeadline.isPending}>
                Set Deadline
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 border-none shadow-xl shadow-black/5 rounded-2xl bg-card">
          <CardHeader className="bg-secondary/30 border-b border-border/50 pb-4 flex flex-row items-center justify-between gap-4 space-y-0">
            <CardTitle className="font-serif flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-primary" /> Configured Deadlines
            </CardTitle>
            <button
              type="button"
              onClick={handleRefresh}
              className="p-2 rounded-full hover:bg-muted transition"
              aria-label="Refresh deadlines"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y border-border/50">
              {deadlines.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">No deadlines have been configured yet.</div>
              ) : (
                deadlines.map(d => {
                  const isClosed =
  d.isLocked || new Date(d.deadlineTimestamp) < new Date();
                  return (
                    <div key={d.id} className={`p-6 flex items-center justify-between transition-colors group ${isClosed ? 'bg-muted/30' : 'bg-white hover:bg-secondary/20'}`}>
                      <div>
                        <h4 className="font-semibold text-lg">{d.name || "Global Deadline"}</h4>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <div className={`font-mono font-bold text-lg ${isClosed ? 'text-muted-foreground' : 'text-primary'}`}>
  {format(new Date(d.deadlineTimestamp), "MMM dd, yyyy")}
</div>

<div className="text-xs text-muted-foreground mt-1">
  {format(new Date(d.deadlineTimestamp), "hh:mm a")}
</div>
                         
{isClosed && (
  <Button
    variant="ghost"
    size="icon"
    onClick={() => handleDownload(d.id, d.name)}
    className="h-9 w-9 text-primary hover:text-foreground"
    title="Download CSV"
  >
    <Download className="h-4 w-4" />
  </Button>
)}
                          {isClosed ? (
                            <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 bg-destructive/10 text-destructive rounded-md">CLOSED</span>
                          ) : (
                            <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-md">ACTIVE</span>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => setDeletingDeadline(d)}
                          title="Delete Deadline"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!deletingDeadline} onOpenChange={(open) => !open && (setDeletingDeadline(null), setDeletePassword(""), setShowDeletePassword(false))}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-destructive">Delete Deadline</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleDeleteDeadline} className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to delete this deadline? Faculty will lose the submission boundary.
              Please enter your admin password to confirm.
            </p>
            <div className="space-y-2">
              <Label>Admin Password</Label>
              <div className="relative">
                <Input
                  type={showDeletePassword ? "text" : "password"}
                  required
                  value={deletePassword}
                  onChange={e => setDeletePassword(e.target.value)}
                  className="rounded-xl pr-10"
                  placeholder="Enter password"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowDeletePassword(!showDeletePassword)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showDeletePassword ? "Hide password" : "Show password"}
                >
                  {showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <Button type="button" variant="outline" onClick={() => setDeletingDeadline(null)} className="rounded-xl">Cancel</Button>
              <Button type="submit" variant="destructive" className="rounded-xl" disabled={deleteDeadline.isPending}>
                Delete Deadline
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
