import { useState } from "react";
import { useCourses, usePrograms, useSemesters, useElectives } from "@/hooks/use-api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, BookMarked, RefreshCw, FileText, ExternalLink, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useUsers, usePreviousAllocations } from "@/hooks/use-api";
import { History, UserCircle } from "lucide-react";

export default function FacultyCourses() {
  const { data: courses = [], refetch: refetchCourses, isRefetching: isRefetchingCourses } = useCourses();
  const { data: programs = [], refetch: refetchPrograms, isRefetching: isRefetchingPrograms } = usePrograms();
  const { data: semesters = [], refetch: refetchSemesters, isRefetching: isRefetchingSemesters } = useSemesters();
  const { data: electives = [], refetch: refetchElectives, isRefetching: isRefetchingElectives } = useElectives();
  const { toast } = useToast();

  const isRefreshing = isRefetchingCourses || isRefetchingPrograms || isRefetchingSemesters || isRefetchingElectives;

  const handleRefresh = async () => {
    try {
      await Promise.all([
        refetchCourses(),
        refetchPrograms(),
        refetchSemesters(),
        refetchElectives()
      ]);
      toast({
        title: "Courses updated",
        description: "Successfully fetched the latest course catalog.",
      });
    } catch (err: any) {
      toast({
        title: "Refresh failed",
        description: "Could not fetch latest courses.",
        variant: "destructive"
      });
    }
  };

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [filterProg, setFilterProg] = useState("ALL");
  const [selectedCourse, setSelectedCourse] = useState<any>(null);

  const getPublicUrl = (path: string | null) => {
    if (!path) return "";
    const { data } = supabase.storage.from('course-pdfs').getPublicUrl(path);
    return data.publicUrl;
  };

  const filteredCourses = (filterType === "ALL" || filterType === "Theory" || filterType === "Lab")
    ? courses.filter(c => {
      const matchSearch = c.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        c.courseName.toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === "ALL" || c.type === filterType;
      const matchProg = filterProg === "ALL" || c.programId.toString() === filterProg;
      return matchSearch && matchType && matchProg;
    })
    : [];

  const activeElectives = (filterType === "ALL" || filterType === "Elective")
    ? electives.filter(e => {
      if (!e.isActive) return false;
      const matchSearch = e.courseCode.toLowerCase().includes(search.toLowerCase()) ||
        e.courseName.toLowerCase().includes(search.toLowerCase());
      return matchSearch;
    })
    : [];

  const noResults = filteredCourses.length === 0 && activeElectives.length === 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-2xl font-serif font-bold text-foreground">Course Catalog</h2>
        <p className="text-muted-foreground mt-1">Browse all available subjects to plan your preferences.</p>
      </div>

      <Card className="border-none shadow-md shadow-black/5 rounded-2xl bg-card">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search by code or name..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10 h-11 rounded-xl bg-secondary/30 border-border/50"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[180px] h-11 rounded-xl bg-secondary/30 border-border/50">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                <SelectItem value="Theory">Theory</SelectItem>
                <SelectItem value="Lab">Laboratory</SelectItem>
                <SelectItem value="Elective">Elective</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterProg} onValueChange={setFilterProg}>
              <SelectTrigger className="w-[200px] h-11 rounded-xl bg-secondary/30 border-border/50">
                <SelectValue placeholder="Program" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Programs</SelectItem>
                {programs.map(p => (
                  <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="h-11 w-11 rounded-xl bg-secondary/30 border-border/50 hover:bg-secondary/50 transition-colors shrink-0"
              title="Refresh Courses"
            >
              <RefreshCw className={`h-5 w-5 text-muted-foreground ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {noResults ? (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            No courses or electives found matching your criteria.
          </div>
        ) : (
          filteredCourses.map(c => {
            const sem = semesters.find(s => s.id === c.semesterId);
            const prog = programs.find(p => p.id === c.programId);
            return (
              <Card key={c.id} className="border border-border/50 shadow-sm hover:shadow-lg transition-shadow rounded-2xl overflow-hidden group">
                <div className={`h-2 w-full ${c.type === 'Theory' ? 'bg-primary' : 'bg-accent'}`} />
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <Badge variant="outline" className="font-mono bg-secondary/50 rounded-md">
                      {c.courseCode}
                    </Badge>
                    <Badge variant={c.type === 'Theory' ? 'default' : 'secondary'} className="rounded-md shadow-sm">
                      {c.type}
                    </Badge>
                  </div>
                  <h3 className="font-serif font-bold text-lg leading-tight mb-2 group-hover:text-primary transition-colors">
                    {c.courseName}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-4">
                    <BookMarked className="h-4 w-4" />
                    <span>{prog?.name} • {sem?.name} • {c.credits} Credits</span>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/50 grid grid-cols-2 gap-3">
                    <div className="w-full">
                      {c.syllabusPath ? (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full h-11 gap-2 rounded-xl border-primary/20 hover:bg-primary/5 hover:text-primary transition-all text-sm"
                              onClick={() => setSelectedCourse(c)}
                            >
                              <FileText className="h-4 w-4" /> View Syllabus
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-[800px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
                            <DialogHeader className="p-6 border-b bg-card">
                              <div className="flex justify-between items-center">
                                <DialogTitle className="font-serif text-xl">
                                  {c.courseCode}: {c.courseName} - Syllabus
                                </DialogTitle>
                                <div className="flex gap-2 mr-8">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-2 rounded-lg"
                                    onClick={() => window.open(getPublicUrl(c.syllabusPath), '_blank')}
                                  >
                                    <ExternalLink className="h-4 w-4" /> Open New Tab
                                  </Button>
                                  <a
                                    href={getPublicUrl(c.syllabusPath)}
                                    download={`${c.courseCode}_Syllabus.pdf`}
                                    className="inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 gap-2 transition-colors"
                                  >
                                    <Download className="h-4 w-4" /> Download
                                  </a>
                                </div>
                              </div>
                            </DialogHeader>
                            <div className="flex-1 bg-muted/30">
                              <iframe
                                src={getPublicUrl(c.syllabusPath)}
                                className="w-full h-full border-none"
                                title={`${c.courseName} Syllabus`}
                              />
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        <Button variant="outline" disabled className="w-full h-11 gap-2 rounded-xl opacity-50 cursor-not-allowed border-primary/20 border-dashed text-sm">
                          <FileText className="h-4 w-4" /> No Syllabus
                        </Button>
                      )}
                    </div>
                    <div className="w-full">
                      <PreviousAllocationsViewer courseId={c.id} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {activeElectives.length > 0 && (
        <div className="space-y-6 mt-12 animate-in slide-in-from-bottom-4 duration-500 pb-12">
          <div className="flex items-center gap-3">
            <div className="h-2 w-2 rounded-full bg-emerald-500" />
            <h2 className="text-xl font-serif font-bold text-foreground">Active Electives</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {activeElectives.map(e => (
              <Card key={`elec-${e.id}`} className="border border-border/50 shadow-sm hover:shadow-lg transition-shadow rounded-2xl overflow-hidden group border-l-4 border-l-emerald-500">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <Badge variant="outline" className="font-mono bg-emerald-50 text-emerald-700 border-emerald-100 rounded-md">
                      {e.courseCode}
                    </Badge>
                    <Badge variant="default" className="bg-emerald-600 rounded-md shadow-sm border-none">
                      Elective
                    </Badge>
                  </div>
                  <h3 className="font-serif font-bold text-lg leading-tight mb-2 group-hover:text-emerald-700 transition-colors">
                    {e.courseName}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-4">
                    <BookMarked className="h-4 w-4" />
                    <span>{e.credits} Credits</span>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/50 grid grid-cols-2 gap-3">
                    <div className="w-full">
                      {e.syllabusPath ? (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full h-11 gap-2 rounded-xl border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 transition-all text-sm"
                              onClick={() => setSelectedCourse(e)}
                            >
                              <FileText className="h-4 w-4" /> View Syllabus
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-[800px] h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
                            <DialogHeader className="p-6 border-b bg-card">
                              <div className="flex justify-between items-center">
                                <DialogTitle className="font-serif text-xl">
                                  {e.courseCode}: {e.courseName} - Elective Syllabus
                                </DialogTitle>
                                <div className="flex gap-2 mr-8">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-2 rounded-lg"
                                    onClick={() => window.open(getPublicUrl(e.syllabusPath), '_blank')}
                                  >
                                    <ExternalLink className="h-4 w-4" /> Open New Tab
                                  </Button>
                                  <a
                                    href={getPublicUrl(e.syllabusPath)}
                                    download={`${e.courseCode}_Syllabus.pdf`}
                                    className="inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 gap-2 transition-colors border-none"
                                  >
                                    <Download className="h-4 w-4" /> Download
                                  </a>
                                </div>
                              </div>
                            </DialogHeader>
                            <div className="flex-1 bg-muted/30">
                              <iframe
                                src={getPublicUrl(e.syllabusPath)}
                                className="w-full h-full border-none"
                                title={`${e.courseName} Syllabus`}
                              />
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        <Button variant="outline" disabled className="w-full h-11 gap-2 rounded-xl opacity-50 cursor-not-allowed border-emerald-200 border-dashed text-sm">
                          <FileText className="h-4 w-4" /> No Syllabus
                        </Button>
                      )}
                    </div>
                    <div className="w-full">
                      <PreviousAllocationsViewer electiveId={e.id} isElective />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PreviousAllocationsViewer({ courseId, electiveId, isElective = false }: { courseId?: number, electiveId?: number, isElective?: boolean }) {
  const { data: allocations = [], isLoading } = usePreviousAllocations(
    isElective ? { electiveId } : { courseId }
  );
  const { data: users = [] } = useUsers();
  const { data: semesters = [] } = useSemesters();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full h-11 gap-2 rounded-xl border-primary/20 hover:bg-primary/5 hover:text-primary transition-all text-sm"
        >
          <History className="h-4 w-4" /> View History
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif">Previous Allocations</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : allocations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground italic">
              No previous allocations found for this {isElective ? "elective" : "course"}.
            </div>
          ) : (
            <div className="space-y-4">
              {allocations
                .sort((a, b) => b.academicYear.localeCompare(a.academicYear))
                .map((alloc) => {
                  const user = users.find(u => u.id === alloc.facultyId);
                  const sem = semesters.find(s => s.id === alloc.semesterId);
                  return (
                    <div key={alloc.id} className="flex items-center justify-between p-3 rounded-xl bg-secondary/30 border border-border/50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                          <UserCircle className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{user?.name || "Unknown Faculty"}</p>
                          <p className="text-xs text-muted-foreground">{sem?.name || `Sem ID: ${alloc.semesterId}`}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="rounded-md">
                        {alloc.academicYear}
                      </Badge>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
