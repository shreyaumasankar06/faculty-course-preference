import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useSemesters, useDeadlines, usePreferences, usePrograms } from "@/hooks/use-api";
import { Card, CardContent } from "@/components/ui/card";
import { Countdown } from "@/components/ui/countdown";
import { CheckCircle2, AlertCircle, BookOpen, Clock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedDashboardDeadlineId, setSelectedDashboardDeadlineId] = useState<string>("");
  const [selectedProgramId, setSelectedProgramId] = useState<string>("all");
  const { data: semesters = [], refetch: refetchSemesters, isRefetching: isRefetchingSemesters } = useSemesters();
  const { data: deadlines = [], refetch: refetchDeadlines, isRefetching: isRefetchingDeadlines } = useDeadlines();
  const { data: preferences = [], refetch: refetchPreferences, isRefetching: isRefetchingPreferences } = usePreferences();
  const { data: programs = [], refetch: refetchPrograms, isRefetching: isRefetchingPrograms } = usePrograms();

  const isRefreshing = isRefetchingSemesters || isRefetchingDeadlines || isRefetchingPreferences || isRefetchingPrograms;

  const handleRefreshStatus = async () => {
    try {
      await Promise.all([
        refetchSemesters(),
        refetchDeadlines(),
        refetchPreferences(),
        refetchPrograms()
      ]);
      toast({
        title: "Status updated",
        description: "Successfully fetched the latest submission status.",
      });
    } catch (err: any) {
      toast({
        title: "Refresh failed",
        description: "Could not fetch latest status.",
        variant: "destructive"
      });
    }
  };

  const allActiveSemesters = semesters.filter(s => s.isActive);
  const activeSemesters = selectedProgramId === "all"
    ? allActiveSemesters
    : allActiveSemesters.filter(s => s.programId.toString() === selectedProgramId);
  // Get applicable deadlines for active semesters
  // Get applicable deadlines (global)
  const activeDeadlines = [...deadlines].sort((a, b) => new Date(a.deadlineTimestamp).getTime() - new Date(b.deadlineTimestamp).getTime());
  const trulyActiveDeadlines = activeDeadlines.filter(d => new Date(d.deadlineTimestamp) > new Date() && !d.isLocked);

  const selectedDashboardDeadline = trulyActiveDeadlines.find(d => d.id.toString() === selectedDashboardDeadlineId);
  const myPrefs = preferences.filter(p => p.facultyId === user?.id);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h2 className="text-3xl font-serif font-bold text-foreground">Welcome, {user?.name}</h2>
        <p className="text-muted-foreground mt-2 text-lg">Manage your course preferences for the upcoming academic session.</p>
      </div>

      {selectedDashboardDeadline && (
        <Countdown targetDate={selectedDashboardDeadline.deadlineTimestamp} />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="border-none shadow-xl shadow-black/5 rounded-2xl bg-card overflow-hidden">
          <div className="h-2 w-full bg-primary" />
          <CardContent className="p-8">
            <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center mb-6">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-serif font-bold mb-2">Active Semesters</h3>
            <p className="text-muted-foreground mb-4">The administration has opened these sessions for preference submission.</p>

            <div className="mb-6 space-y-2">
              <span className="text-xs font-bold text-primary uppercase tracking-wider ml-1">Filter by Program</span>
              <Select value={selectedProgramId} onValueChange={setSelectedProgramId}>
                <SelectTrigger className="h-11 rounded-xl bg-white shadow-sm border-border/50 font-medium hover:bg-secondary/50 transition-colors">
                  <SelectValue placeholder="All Programs" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-border/50 shadow-2xl">
                  <SelectItem value="all">All Programs</SelectItem>
                  {programs.map(p => (
                    <SelectItem key={p.id} value={p.id.toString()}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              {activeSemesters.length === 0 ? (
                <div className="text-sm p-4 bg-secondary rounded-lg">No active semesters currently open.</div>
              ) : (
                activeSemesters.map(s => {
                  const prog = programs.find(p => p.id === s.programId);
                  return (
                    <div key={s.id} className="p-4 border rounded-xl flex items-center justify-between bg-white">
                      <div>
                        <p className="font-semibold text-foreground">{prog?.name}</p>
                        <p className="text-sm text-muted-foreground">{s.name}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl shadow-black/5 rounded-2xl bg-card overflow-hidden">
          <div className="h-2 w-full bg-accent" />
          <CardContent className="p-8 flex flex-col h-full">
            <div className="flex justify-between items-start mb-6">
              <div className="h-12 w-12 bg-accent/10 rounded-xl flex items-center justify-center">
                <Clock className="h-6 w-6 text-accent" />
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefreshStatus}
                disabled={isRefreshing}
                className="hover:bg-accent/10 hover:text-accent rounded-full transition-colors"
                title="Refresh Status"
              >
                <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            <h3 className="text-xl font-serif font-bold mb-2">Submission Status</h3>
            <p className="text-muted-foreground mb-6 flex-1">Check if you have completed your requirements for the current cycle.</p>

            <div className="mb-6 space-y-2">
              <span className="text-xs font-bold text-accent uppercase tracking-wider ml-1">Active Deadlines</span>
              <Select value={selectedDashboardDeadlineId} onValueChange={setSelectedDashboardDeadlineId}>
                <SelectTrigger className="h-11 rounded-xl bg-white shadow-sm border-border/50 font-medium hover:bg-secondary/50 transition-colors">
                  <SelectValue placeholder="Select an Active Deadline..." />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-border/50 shadow-2xl">
                  {trulyActiveDeadlines.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">No active deadlines available</div>
                  ) : (
                    trulyActiveDeadlines.map(d => (
                      <SelectItem key={d.id} value={d.id.toString()}>
                        {d.name || "Global Cycle"}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {allActiveSemesters.length > 0 ? (
              <div className="bg-secondary/30 p-6 rounded-xl border border-border/50 text-center space-y-4">
                {myPrefs.length >= allActiveSemesters.length ? (
                  <>
                    <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center">
                      <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                    </div>
                    <p className="font-semibold text-lg text-emerald-700">All caught up!</p>
                    <p className="text-sm text-muted-foreground">You have submitted preferences for all active semesters.</p>
                  </>
                ) : (
                  <>
                    <div className="mx-auto w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center">
                      <AlertCircle className="h-8 w-8 text-amber-600" />
                    </div>
                    <p className="font-semibold text-lg text-amber-700">Action Required</p>
                    <p className="text-sm text-muted-foreground">You have pending submissions for active semesters.</p>
                    {selectedDashboardDeadlineId ? (
                      <Button asChild className="w-full mt-2 rounded-xl shadow-lg hover:-translate-y-0.5 transition-transform">
                        <Link href={`/faculty/preferences?deadlineId=${selectedDashboardDeadlineId}`}>
                          Submit for {selectedDashboardDeadline?.name || "this cycle"}
                        </Link>
                      </Button>
                    ) : (
                      <p className="text-xs text-muted-foreground bg-white/50 p-2 rounded-lg border border-border/30">
                        Select a deadline cycle above to proceed with submission.
                      </p>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="bg-secondary/30 p-6 rounded-xl border border-border/50 text-center">
                <p className="text-muted-foreground">No action required at this time.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
