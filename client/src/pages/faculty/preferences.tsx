import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useCourses, useSemesters, usePrograms, useSubmitPreferences, useDeadlines, usePreferences } from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertCircle, CheckCircle2, Lock, RefreshCw } from "lucide-react";
import { Countdown } from "@/components/ui/countdown";
import { useToast } from "@/hooks/use-toast";

export default function FacultyPreferences() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: courses = [], refetch: refetchCourses, isRefetching: isRefetchingCourses } = useCourses();
  const { data: semesters = [], refetch: refetchSemesters, isRefetching: isRefetchingSemesters } = useSemesters();
  const { data: programs = [], refetch: refetchPrograms, isRefetching: isRefetchingPrograms } = usePrograms();
  const { data: deadlines = [], refetch: refetchDeadlines, isRefetching: isRefetchingDeadlines } = useDeadlines();
  const { data: existingPrefs = [], refetch: refetchPrefs, isRefetching: isRefetchingPrefs } = usePreferences();
  const submitPrefs = useSubmitPreferences();

  const isRefreshing = isRefetchingCourses || isRefetchingSemesters || isRefetchingPrograms || isRefetchingDeadlines || isRefetchingPrefs;

  const handleRefresh = async () => {
    try {
      await Promise.all([
        refetchCourses(),
        refetchSemesters(),
        refetchPrograms(),
        refetchDeadlines(),
        refetchPrefs()
      ]);
      toast({
        title: "Courses updated",
        description: "Successfully fetched the latest data.",
      });
    } catch (err: any) {
      toast({
        title: "Refresh failed",
        description: "Could not fetch latest courses.",
        variant: "destructive"
      });
    }
  };

  const activeSemesters = semesters.filter(s => s.isActive);
  const [selectedSemId, setSelectedSemId] = useState<string>(activeSemesters[0]?.id.toString() || "");

  const [selectedTheory, setSelectedTheory] = useState<number[]>([]);
  const [selectedLab, setSelectedLab] = useState<number[]>([]);

  if (activeSemesters.length === 0) {
    return (
      <div className="p-12 text-center bg-white rounded-2xl border shadow-sm">
        <Lock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-2xl font-serif font-bold text-foreground">Submissions Closed</h2>
        <p className="text-muted-foreground mt-2">There are no active semesters currently accepting preferences.</p>
      </div>
    );
  }

  const currentSemId = parseInt(selectedSemId);
  const semCourses = courses.filter(c => c.semesterId === currentSemId);
  const theoryCourses = semCourses.filter(c => c.type === 'Theory');
  const labCourses = semCourses.filter(c => c.type === 'Lab');

  // Check deadline
  const semDeadline = deadlines.find(d => d.semesterId === currentSemId);
  const isPastDeadline = semDeadline ? new Date(semDeadline.deadlineTimestamp) < new Date() : false;

  // Check if already submitted
  const alreadySubmitted = existingPrefs.some(p => p.facultyId === user?.id && p.semesterId === currentSemId);

  const handleToggleTheory = (id: number) => {
    setSelectedTheory(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleToggleLab = (id: number) => {
    setSelectedLab(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSubmit = () => {
    if (selectedTheory.length === 0 && selectedLab.length === 0) return;
    submitPrefs.mutate({
      facultyId: user!.id,
      semesterId: currentSemId,
      theoryCourseIds: selectedTheory,
      labCourseIds: selectedLab
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif font-bold text-foreground">Submit Preferences</h2>
          <p className="text-muted-foreground mt-1">Select the courses you wish to teach.</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedSemId} onValueChange={setSelectedSemId}>
            <SelectTrigger className="w-[250px] h-11 rounded-xl bg-white border-border shadow-sm">
              <SelectValue placeholder="Select Semester" />
            </SelectTrigger>
            <SelectContent>
              {activeSemesters.map(s => (
                <SelectItem key={s.id} value={s.id.toString()}>
                  {programs.find(p=>p.id===s.programId)?.name} - {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button 
            variant="outline" 
            size="icon"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="h-11 w-11 rounded-xl bg-white shadow-sm hover:bg-secondary/50 transition-colors shrink-0"
            title="Refresh Courses"
          >
            <RefreshCw className={`h-5 w-5 text-muted-foreground ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {semDeadline && !isPastDeadline && !alreadySubmitted && (
        <Countdown targetDate={semDeadline.deadlineTimestamp} />
      )}

      {alreadySubmitted ? (
        <Card className="border-emerald-200 bg-emerald-50/50 shadow-sm rounded-2xl">
          <CardContent className="p-8 text-center">
            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-emerald-800">Preferences Submitted</h3>
            <p className="text-emerald-600/80 mt-2 max-w-md mx-auto">
              We have successfully received your course preferences for this semester. You will be notified once the final allocation is published.
            </p>
          </CardContent>
        </Card>
      ) : isPastDeadline ? (
        <Card className="border-destructive/20 bg-destructive/5 shadow-sm rounded-2xl">
          <CardContent className="p-8 text-center">
            <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
              <Lock className="h-8 w-8 text-destructive" />
            </div>
            <h3 className="text-xl font-bold text-destructive">Submission Deadline Passed</h3>
            <p className="text-destructive/80 mt-2 max-w-md mx-auto">
              The window to submit preferences for this semester has closed. Please contact the administration if you have questions.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="border-none shadow-lg shadow-black/5 rounded-2xl bg-card">
            <CardHeader className="bg-primary/5 border-b border-border/50 pb-4">
              <CardTitle className="font-serif text-primary">Theory Courses</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y border-border/50 max-h-[500px] overflow-y-auto">
                {theoryCourses.length === 0 ? (
                  <div className="p-6 text-center text-muted-foreground">No theory courses available.</div>
                ) : theoryCourses.map(c => (
                  <label key={c.id} className="p-5 flex items-start gap-4 hover:bg-secondary/30 cursor-pointer transition-colors">
                    <Checkbox 
                      className="mt-1 rounded-sm data-[state=checked]:bg-primary" 
                      checked={selectedTheory.includes(c.id)}
                      onCheckedChange={() => handleToggleTheory(c.id)}
                    />
                    <div>
                      <p className="font-bold text-foreground">{c.courseName}</p>
                      <p className="font-mono text-sm text-muted-foreground mt-1">{c.courseCode}</p>
                    </div>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg shadow-black/5 rounded-2xl bg-card">
            <CardHeader className="bg-accent/5 border-b border-border/50 pb-4">
              <CardTitle className="font-serif text-accent">Laboratory Courses</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y border-border/50 max-h-[500px] overflow-y-auto">
                {labCourses.length === 0 ? (
                  <div className="p-6 text-center text-muted-foreground">No lab courses available.</div>
                ) : labCourses.map(c => (
                  <label key={c.id} className="p-5 flex items-start gap-4 hover:bg-secondary/30 cursor-pointer transition-colors">
                    <Checkbox 
                      className="mt-1 rounded-sm data-[state=checked]:bg-accent data-[state=checked]:border-accent" 
                      checked={selectedLab.includes(c.id)}
                      onCheckedChange={() => handleToggleLab(c.id)}
                    />
                    <div>
                      <p className="font-bold text-foreground">{c.courseName}</p>
                      <p className="font-mono text-sm text-muted-foreground mt-1">{c.courseCode}</p>
                    </div>
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {!alreadySubmitted && !isPastDeadline && (
        <div className="flex justify-end pt-4">
          <Button 
            size="lg" 
            className="rounded-xl px-8 shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-transform text-base"
            onClick={handleSubmit}
            disabled={submitPrefs.isPending || (selectedTheory.length === 0 && selectedLab.length === 0)}
          >
            Submit Final Preferences
          </Button>
        </div>
      )}
    </div>
  );
}
