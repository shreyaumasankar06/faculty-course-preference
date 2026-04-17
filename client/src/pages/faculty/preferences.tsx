import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useCourses, useSemesters, useSubmitPreferences, useDeadlines, usePreferences, useElectives } from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, Lock, RefreshCw, Layers, ListTodo, Star } from "lucide-react";
import { Countdown } from "@/components/ui/countdown";
import { useToast } from "@/hooks/use-toast";
import type { Course } from "@shared/schema";

export default function FacultyPreferences() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: courses = [], refetch: refetchCourses, isRefetching: isRefetchingCourses } = useCourses();
  const { data: semesters = [], refetch: refetchSemesters, isRefetching: isRefetchingSemesters } = useSemesters();
  const { data: deadlines = [], refetch: refetchDeadlines, isRefetching: isRefetchingDeadlines } = useDeadlines();
  const { data: existingPrefs = [], refetch: refetchPrefs, isRefetching: isRefetchingPrefs } = usePreferences();
  const { data: electives = [], refetch: refetchElectives, isRefetching: isRefetchingElectives } = useElectives();
  const submitPrefs = useSubmitPreferences();

  const isRefreshing = isRefetchingCourses || isRefetchingSemesters || isRefetchingDeadlines || isRefetchingPrefs || isRefetchingElectives;

  const handleRefresh = async () => {
    try {
      await Promise.all([
        refetchCourses(),
        refetchSemesters(),
        refetchDeadlines(),
        refetchPrefs(),
        refetchElectives()
      ]);
      toast({ title: "Data updated", description: "Successfully fetched the latest courses and deadlines." });
    } catch (err: any) {
      toast({ title: "Refresh failed", description: "Could not fetch latest data.", variant: "destructive" });
    }
  };

  const activeSemesters = semesters.filter(s => s.isActive);
  const activeSemesterIds = activeSemesters.map(s => s.id);

  const [selectedDeadlineId, setSelectedDeadlineId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!selectedDeadlineId && deadlines.length > 0) {
      const now = new Date();
      const firstOpenDeadline = deadlines.find(d => !d.isLocked && new Date(d.deadlineTimestamp) >= now);
      setSelectedDeadlineId((firstOpenDeadline ?? deadlines[0]).id.toString());
    }
  }, [deadlines, selectedDeadlineId]);

  // Preference State
  const [theoryPref1, setTheoryPref1] = useState<string>("none");
  const [theoryPref2, setTheoryPref2] = useState<string>("none");
  const [theoryPref3, setTheoryPref3] = useState<string>("none");
  const [theoryPref4, setTheoryPref4] = useState<string>("none");
  const [labPref1, setLabPref1] = useState<string>("none");
  const [labPref2, setLabPref2] = useState<string>("none");
  const [labPref3, setLabPref3] = useState<string>("none");
  const [coursesChecklist, setCoursesChecklist] = useState<number[]>([]);
  const [electivesChecklist, setElectivesChecklist] = useState<number[]>([]);

  if (activeSemesters.length === 0) {
    return (
      <div className="p-12 text-center bg-white rounded-2xl border shadow-sm">
        <Lock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-2xl font-serif font-bold text-foreground">Submissions Closed</h2>
        <p className="text-muted-foreground mt-2">There are no active semesters currently accepting preferences.</p>
      </div>
    );
  }

  const semCourses = courses.filter(c => activeSemesterIds.includes(c.semesterId));
  const theoryCourses = semCourses.filter(c => c.type === 'Theory');
  const labCourses = semCourses.filter(c => c.type === 'Lab');
  const activeElectives = electives.filter(e => e.isActive);

  const semDeadline = deadlines.find(d => d.id.toString() === selectedDeadlineId);
  const isPastDeadline = semDeadline ? new Date(semDeadline.deadlineTimestamp) < new Date() || semDeadline.isLocked : false;
  const alreadySubmitted = existingPrefs.some(p => p.facultyId === user?.id && p.deadlineId === (semDeadline?.id || -1));

  const handleToggleChecklist = (id: number, type: 'course' | 'elective') => {
    if (type === 'course') {
      setCoursesChecklist(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    } else {
      setElectivesChecklist(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    }
  };

  const handleSubmit = () => {
    if (!selectedDeadlineId) return;

    submitPrefs.mutate({
      facultyId: user!.id,
      deadlineId: parseInt(selectedDeadlineId),
      theoryPref1: theoryPref1 !== "none" ? parseInt(theoryPref1) : null,
      theoryPref2: theoryPref2 !== "none" ? parseInt(theoryPref2) : null,
      theoryPref3: theoryPref3 !== "none" ? parseInt(theoryPref3) : null,
      theoryPref4: theoryPref4 !== "none" ? parseInt(theoryPref4) : null,
      labPref1: labPref1 !== "none" ? parseInt(labPref1) : null,
      labPref2: labPref2 !== "none" ? parseInt(labPref2) : null,
      labPref3: labPref3 !== "none" ? parseInt(labPref3) : null,
      coursesChecklist,
      electivesChecklist,
    });
  };

  const selectedTheoryValues = [theoryPref1, theoryPref2, theoryPref3, theoryPref4];
  const selectedLabValues = [labPref1, labPref2, labPref3];
  const getSlotOptions = (options: Course[], currentValue: string, selectedValues: string[]) =>
    options.filter(
      c =>
        c.id.toString() === currentValue ||
        !selectedValues.includes(c.id.toString())
    );

  const renderSlot = (label: string, value: string, onChange: (val: string) => void, options: Course[]) => (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full bg-white/50 backdrop-blur-sm border-border/50 rounded-xl focus:ring-primary/20">
          <SelectValue placeholder="Select a course" />
        </SelectTrigger>
        <SelectContent className="max-h-[300px] rounded-xl shadow-2xl">
          <SelectItem value="none" className="text-muted-foreground italic">No preference</SelectItem>
          {options.map(c => (
            <SelectItem key={c.id} value={c.id.toString()}>
              {c.courseName} <span className="text-xs text-muted-foreground font-mono ml-2">({c.courseCode})</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const selectedTheoryIds = selectedTheoryValues.filter(v => v !== "none").map(Number);
  const selectedLabIds = selectedLabValues.filter(v => v !== "none").map(Number);
  const preferredCourseIds = new Set<number>([
    ...selectedTheoryIds,
    ...selectedLabIds,
    ...coursesChecklist,
  ]);
  const preferredElectiveIds = new Set<number>(electivesChecklist);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredCourseRows = useMemo(
    () =>
      semCourses.filter(c => {
        if (!normalizedSearch) return true;
        return (
          c.courseName.toLowerCase().includes(normalizedSearch) ||
          c.courseCode.toLowerCase().includes(normalizedSearch)
        );
      }),
    [semCourses, normalizedSearch]
  );
  const filteredElectiveRows = useMemo(
    () =>
      activeElectives.filter(e => {
        if (!normalizedSearch) return true;
        return (
          e.courseName.toLowerCase().includes(normalizedSearch) ||
          e.courseCode.toLowerCase().includes(normalizedSearch)
        );
      }),
    [activeElectives, normalizedSearch]
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-3xl font-serif font-bold text-foreground">Course Preferences</h2>
          <p className="text-muted-foreground mt-1 text-lg">Set your priority for theory and lab courses.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col gap-1.5 min-w-[220px]">
            <span className="text-xs font-bold text-primary uppercase tracking-[0.1em] ml-1">Deadline Cycle</span>
            <Select value={selectedDeadlineId} onValueChange={setSelectedDeadlineId}>
              <SelectTrigger className="h-11 rounded-xl bg-white shadow-sm border-border/50 font-medium hover:bg-secondary/50 transition-colors">
                <SelectValue placeholder="Select Cycle" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border/50 shadow-2xl">
                {deadlines.map(d => (
                  <SelectItem key={d.id} value={d.id.toString()}>
                    {d.name || "Global"} {d.isLocked ? " (Locked)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            variant="outline" size="icon" onClick={handleRefresh} disabled={isRefreshing}
            className="h-11 w-11 rounded-xl bg-white shadow-sm hover:bg-secondary/50 transition-all mt-6"
          >
            <RefreshCw className={`h-5 w-5 text-muted-foreground ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {semDeadline && !isPastDeadline && !alreadySubmitted && (
        <Countdown targetDate={semDeadline.deadlineTimestamp} />
      )}

      {alreadySubmitted ? (
        <Card className="border-emerald-200 bg-emerald-50/20 shadow-xl shadow-emerald-500/5 rounded-3xl overflow-hidden">
          <CardContent className="p-12 text-center bg-gradient-to-br from-emerald-50/50 to-white">
            <div className="mx-auto w-20 h-20 bg-emerald-100 rounded-2xl flex items-center justify-center mb-6 shadow-inner rotate-3">
              <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            </div>
            <h3 className="text-2xl font-bold text-emerald-900 font-serif">Preferences Submitted</h3>
            <p className="text-emerald-700/70 mt-3 max-w-md mx-auto text-lg leading-relaxed">
              Successfully received! Your choices for the <strong>{semDeadline?.name}</strong> cycle are now being processed by the administration.
            </p>
          </CardContent>
        </Card>
      ) : isPastDeadline ? (
        <Card className="border-destructive/20 bg-destructive/5 shadow-xl rounded-3xl overflow-hidden">
          <CardContent className="p-12 text-center">
            <div className="mx-auto w-20 h-20 bg-destructive/10 rounded-2xl flex items-center justify-center mb-6 -rotate-3">
              <Lock className="h-10 w-10 text-destructive" />
            </div>
            <h3 className="text-2xl font-bold text-destructive font-serif">Window Closed</h3>
            <p className="text-destructive/70 mt-3 max-w-md mx-auto text-lg">
              The deadline for <strong>{semDeadline?.name || "this cycle"}</strong> has passed. Contact administration for manual updates.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="border-none shadow-2xl shadow-black/[0.03] rounded-3xl bg-white overflow-hidden">
              <CardHeader className="bg-primary/5 px-8 py-6 border-b border-primary/10">
                <div className="flex items-center gap-3">
                  <Layers className="h-6 w-6 text-primary" />
                  <CardTitle className="font-serif text-2xl text-primary">Theory Slots</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                {renderSlot("Priority 1", theoryPref1, setTheoryPref1, getSlotOptions(theoryCourses, theoryPref1, selectedTheoryValues))}
                {renderSlot("Priority 2", theoryPref2, setTheoryPref2, getSlotOptions(theoryCourses, theoryPref2, selectedTheoryValues))}
                {renderSlot("Priority 3", theoryPref3, setTheoryPref3, getSlotOptions(theoryCourses, theoryPref3, selectedTheoryValues))}
                {renderSlot("Priority 4", theoryPref4, setTheoryPref4, getSlotOptions(theoryCourses, theoryPref4, selectedTheoryValues))}
              </CardContent>
            </Card>

            <Card className="border-none shadow-2xl shadow-black/[0.03] rounded-3xl bg-white overflow-hidden">
              <CardHeader className="bg-accent/5 px-8 py-6 border-b border-accent/10">
                <div className="flex items-center gap-3">
                  <Layers className="h-6 w-6 text-accent" />
                  <CardTitle className="font-serif text-2xl text-accent">Lab Slots</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                {renderSlot("Priority 1", labPref1, setLabPref1, getSlotOptions(labCourses, labPref1, selectedLabValues))}
                {renderSlot("Priority 2", labPref2, setLabPref2, getSlotOptions(labCourses, labPref2, selectedLabValues))}
                {renderSlot("Priority 3", labPref3, setLabPref3, getSlotOptions(labCourses, labPref3, selectedLabValues))}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="border-none shadow-xl rounded-3xl bg-white overflow-hidden">
              <CardHeader className="px-8 py-6 border-b flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <ListTodo className="h-6 w-6 text-muted-foreground" />
                  <CardTitle className="text-xl">Course Checklist</CardTitle>
                </div>
                <span className="text-xs font-bold text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                  {coursesChecklist.length} selected
                </span>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[400px] overflow-y-auto divide-y divide-border/50">
                  {semCourses.map(c => (
                    <label key={c.id} className="group p-5 flex items-start gap-4 hover:bg-secondary/20 cursor-pointer transition-colors">
                      <Checkbox
                        className="mt-1 ring-offset-background focus-visible:ring-2 focus-visible:ring-primary"
                        checked={coursesChecklist.includes(c.id)}
                        onCheckedChange={() => handleToggleChecklist(c.id, 'course')}
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-foreground group-hover:text-primary transition-colors">{c.courseName}</p>
                        <p className="text-xs font-mono text-muted-foreground mt-1">{c.courseCode} • {c.type}</p>
                      </div>
                    </label>
                  ))}
                  {semCourses.length === 0 && <div className="p-10 text-center text-muted-foreground">No courses available for this semester.</div>}
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-xl rounded-3xl bg-white overflow-hidden">
              <CardHeader className="px-8 py-6 border-b flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <Star className="h-6 w-6 text-amber-500" />
                  <CardTitle className="text-xl">Electives Checklist</CardTitle>
                </div>
                <span className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
                  {electivesChecklist.length} selected
                </span>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[400px] overflow-y-auto divide-y divide-border/50">
                  {activeElectives.map(e => (
                    <label key={e.id} className="group p-5 flex items-start gap-4 hover:bg-amber-50/30 cursor-pointer transition-colors">
                      <Checkbox
                        className="mt-1 data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
                        checked={electivesChecklist.includes(e.id)}
                        onCheckedChange={() => handleToggleChecklist(e.id, 'elective')}
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-foreground group-hover:text-amber-600 transition-colors">{e.courseName}</p>
                        <p className="text-xs font-mono text-muted-foreground mt-1">{e.courseCode}</p>
                      </div>
                    </label>
                  ))}
                  {activeElectives.length === 0 && <div className="p-10 text-center text-muted-foreground">No active electives available.</div>}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-none shadow-xl rounded-3xl bg-white overflow-hidden">
            <CardHeader className="px-8 py-6 border-b space-y-4">
              <div className="flex items-center justify-between gap-4">
                <CardTitle className="text-xl">Search and Review Preferred Subjects</CardTitle>
                <Badge variant="outline" className="rounded-full">
                  Theory/Lab: {preferredCourseIds.size} | Electives: {preferredElectiveIds.size}
                </Badge>
              </div>
              <Input
                placeholder="Search by subject name or code"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-md"
              />
            </CardHeader>
            <CardContent className="p-0">
              <div className="p-6 border-b">
                <h4 className="font-semibold mb-3">Theory and Lab Subjects</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Preferred</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCourseRows.map((course) => (
                      <TableRow key={course.id}>
                        <TableCell className="font-mono">{course.courseCode}</TableCell>
                        <TableCell>{course.courseName}</TableCell>
                        <TableCell>{course.type}</TableCell>
                        <TableCell>
                          {preferredCourseIds.has(course.id) ? (
                            <Badge className="bg-emerald-600 hover:bg-emerald-600">Selected</Badge>
                          ) : (
                            <Badge variant="secondary">Not selected</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredCourseRows.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                          No matching theory/lab subjects found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="p-6">
                <h4 className="font-semibold mb-3">Electives</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Elective</TableHead>
                      <TableHead>Preferred</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredElectiveRows.map((elective) => (
                      <TableRow key={elective.id}>
                        <TableCell className="font-mono">{elective.courseCode}</TableCell>
                        <TableCell>{elective.courseName}</TableCell>
                        <TableCell>
                          {preferredElectiveIds.has(elective.id) ? (
                            <Badge className="bg-emerald-600 hover:bg-emerald-600">Selected</Badge>
                          ) : (
                            <Badge variant="secondary">Not selected</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredElectiveRows.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                          No matching electives found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-4xl px-6 z-50">
            <div className="bg-white/80 backdrop-blur-xl border border-white/20 p-4 rounded-3xl shadow-2xl flex items-center justify-between gap-6 ring-1 ring-black/5">
              <div className="hidden sm:block pl-4">
                <p className="text-sm font-medium text-muted-foreground">Ready to submit?</p>
                <p className="text-xs text-muted-foreground/60">Preferences for {semDeadline?.name || "selected cycle"}</p>
              </div>
              <Button
                size="lg"
                className="rounded-2xl px-12 h-14 shadow-xl shadow-primary/25 hover:-translate-y-1 hover:shadow-2xl transition-all text-lg font-bold"
                onClick={handleSubmit}
                disabled={submitPrefs.isPending}
              >
                {submitPrefs.isPending ? "Submitting..." : "Submit My Preferences"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
