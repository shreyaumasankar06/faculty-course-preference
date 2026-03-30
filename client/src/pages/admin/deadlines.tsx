import { useState } from "react";
import { useDeadlines, useSemesters, usePrograms, useCreateDeadline } from "@/hooks/use-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarClock, Plus, RefreshCw } from "lucide-react";
import { format } from "date-fns";

export default function AdminDeadlines() {
  const { data: deadlines = [], refetch: refetchDeadlines } = useDeadlines();
  const { data: semesters = [], refetch: refetchSemesters } = useSemesters();
  const { data: programs = [], refetch: refetchPrograms } = usePrograms();
  const createDeadline = useCreateDeadline();

  const [semesterId, setSemesterId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("23:59");

  const activeSemesters = semesters.filter(s => s.isActive);

  const handleRefresh = () => {
    // Refresh all dependent data so names/labels stay consistent.
    void Promise.all([refetchDeadlines(), refetchSemesters(), refetchPrograms()]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!semesterId || !date) return;
    
    const dateTimeString = `${date}T${time}:00`;
    createDeadline.mutate({ 
      semesterId: parseInt(semesterId), 
      deadlineTimestamp: new Date(dateTimeString),
      isLocked: false
    }, {
      onSuccess: () => { setSemesterId(""); setDate(""); }
    });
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
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label>Active Semester</Label>
                <Select value={semesterId} onValueChange={setSemesterId} required>
                  <SelectTrigger className="rounded-xl bg-background border-border">
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    {activeSemesters.length === 0 && <SelectItem value="none" disabled>No active semesters</SelectItem>}
                    {activeSemesters.map(s => (
                      <SelectItem key={s.id} value={s.id.toString()}>
                        {programs.find(p=>p.id===s.programId)?.name} - {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Closing Date</Label>
                <Input type="date" required value={date} onChange={e=>setDate(e.target.value)} className="rounded-xl border-border bg-background" />
              </div>
              <div className="space-y-2">
                <Label>Closing Time</Label>
                <Input type="time" required value={time} onChange={e=>setTime(e.target.value)} className="rounded-xl border-border bg-background" />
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
                  const isPast = new Date(d.deadlineTimestamp) < new Date();
                  const sem = semesters.find(s => s.id === d.semesterId);
                  const prog = programs.find(p => p.id === sem?.programId);
                  
                  return (
                    <div key={d.id} className={`p-6 flex items-center justify-between transition-colors ${isPast ? 'bg-muted/30' : 'bg-white hover:bg-secondary/20'}`}>
                      <div>
                        <h4 className="font-semibold text-lg">{prog?.name}</h4>
                        <p className="text-muted-foreground">{sem?.name}</p>
                      </div>
                      <div className="text-right">
                        <div className={`font-mono font-bold text-lg ${isPast ? 'text-muted-foreground' : 'text-primary'}`}>
                          {format(new Date(d.deadlineTimestamp), "MMM dd, yyyy")}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {format(new Date(d.deadlineTimestamp), "hh:mm a")}
                        </div>
                        {isPast ? (
                          <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 bg-destructive/10 text-destructive rounded-md">CLOSED</span>
                        ) : (
                          <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-md">ACTIVE</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
