import { useState } from "react";
import { usePrograms, useSemesters, useCourses, useCreateProgram, useCreateSemester, useCreateCourse, useSetActiveSemester } from "@/hooks/use-api";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Upload, CheckCircle2, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminScheme() {
  const { toast } = useToast();
  const { data: programs = [], refetch: refetchPrograms } = usePrograms();
  const { data: semesters = [], refetch: refetchSemesters } = useSemesters();
  const { data: courses = [], refetch: refetchCourses } = useCourses();

  const createProgram = useCreateProgram();
  const createSemester = useCreateSemester();
  const createCourse = useCreateCourse();
  const setActiveSemester = useSetActiveSemester();

  const [programName, setProgramName] = useState("");
  const [semesterName, setSemesterName] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState("");
  
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [courseType, setCourseType] = useState("THEORY");
  const [courseSemId, setCourseSemId] = useState("");

  const handleRefresh = () => {
    // Refresh all scheme-related lists together.
    void Promise.all([refetchPrograms(), refetchSemesters(), refetchCourses()]);
  };

  const handleCreateProgram = (e: React.FormEvent) => {
    e.preventDefault();
    createProgram.mutate({ name: programName }, {
      onSuccess: () => setProgramName("")
    });
  };

  const handleCreateSemester = (e: React.FormEvent) => {
    e.preventDefault();
    if(!selectedProgramId) return;
    createSemester.mutate({ name: semesterName, programId: parseInt(selectedProgramId), isActive: false }, {
      onSuccess: () => { setSemesterName(""); setSelectedProgramId(""); }
    });
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if(!courseSemId) return;
    const sem = semesters.find(s => s.id === parseInt(courseSemId));
    if(!sem) return;

    createCourse.mutate({ 
      courseCode, courseName, type: courseType, 
      semesterId: sem.id, programId: sem.programId, syllabusText: "" 
    }, {
      onSuccess: () => { setCourseCode(""); setCourseName(""); setCourseSemId(""); }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-serif font-bold text-foreground">Subject Scheme</h2>
          <p className="text-muted-foreground mt-1">Manage academic structures and curriculum</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-2 bg-white"
            onClick={() => toast({ title: "Mock Action", description: "CSV upload simulated" })}
          >
            <Upload className="h-4 w-4" /> Import CSV
          </Button>
          <button
            type="button"
            onClick={handleRefresh}
            className="p-2 rounded-xl border border-border bg-white hover:bg-muted transition"
            aria-label="Refresh scheme data"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Card className="border-none shadow-xl shadow-black/5 rounded-2xl overflow-hidden bg-card">
        <Tabs defaultValue="courses" className="w-full">
          <div className="px-6 pt-4 border-b border-border/50 bg-secondary/20">
            <TabsList className="bg-transparent border-none gap-6 pb-4">
              <TabsTrigger value="courses" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary rounded-none px-2 text-base">Courses</TabsTrigger>
              <TabsTrigger value="semesters" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary rounded-none px-2 text-base">Semesters</TabsTrigger>
              <TabsTrigger value="programs" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary rounded-none px-2 text-base">Programs</TabsTrigger>
            </TabsList>
          </div>

          <CardContent className="p-0">
            {/* COURSES TAB */}
            <TabsContent value="courses" className="m-0 focus-visible:ring-0">
              <div className="p-6 flex justify-between items-center bg-white">
                <h3 className="font-semibold text-lg">Course Directory</h3>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="gap-2 rounded-xl"><Plus className="h-4 w-4" /> Add Course</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px] rounded-2xl">
                    <DialogHeader>
                      <DialogTitle className="font-serif">Add New Course</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateCourse} className="space-y-4 pt-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Course Code</Label>
                          <Input required value={courseCode} onChange={e => setCourseCode(e.target.value)} placeholder="CS101" className="rounded-xl"/>
                        </div>
                        <div className="space-y-2">
                          <Label>Type</Label>
                          <Select value={courseType} onValueChange={setCourseType}>
                            <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="THEORY">Theory</SelectItem>
                              <SelectItem value="LAB">Lab</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Course Name</Label>
                        <Input required value={courseName} onChange={e => setCourseName(e.target.value)} placeholder="Data Structures" className="rounded-xl"/>
                      </div>
                      <div className="space-y-2">
                        <Label>Assign to Semester</Label>
                        <Select value={courseSemId} onValueChange={setCourseSemId} required>
                          <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select semester..." /></SelectTrigger>
                          <SelectContent>
                            {semesters.map(s => (
                              <SelectItem key={s.id} value={s.id.toString()}>{programs.find(p=>p.id===s.programId)?.name} - {s.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button type="submit" className="w-full rounded-xl mt-4" disabled={createCourse.isPending}>Create Course</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <Table>
                <TableHeader className="bg-secondary/40">
                  <TableRow>
                    <TableHead className="font-semibold text-foreground pl-6">Code</TableHead>
                    <TableHead className="font-semibold text-foreground">Name</TableHead>
                    <TableHead className="font-semibold text-foreground">Type</TableHead>
                    <TableHead className="font-semibold text-foreground">Program & Semester</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No courses found. Create one to get started.</TableCell></TableRow>
                  ) : courses.map(c => (
                    <TableRow key={c.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-mono font-medium pl-6">{c.courseCode}</TableCell>
                      <TableCell className="font-medium">{c.courseName}</TableCell>
                      <TableCell>
                        <Badge variant={c.type === 'THEORY' ? 'default' : 'secondary'} className="rounded-md font-semibold tracking-wide">
                          {c.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {programs.find(p => p.id === c.programId)?.name} • {semesters.find(s => s.id === c.semesterId)?.name}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            {/* SEMESTERS TAB */}
            <TabsContent value="semesters" className="m-0 focus-visible:ring-0">
              <div className="p-6 flex justify-between items-center bg-white">
                <h3 className="font-semibold text-lg">Academic Semesters</h3>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="gap-2 rounded-xl"><Plus className="h-4 w-4" /> Add Semester</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px] rounded-2xl">
                    <DialogHeader>
                      <DialogTitle className="font-serif">Add New Semester</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateSemester} className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label>Program</Label>
                        <Select value={selectedProgramId} onValueChange={setSelectedProgramId} required>
                          <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select program..." /></SelectTrigger>
                          <SelectContent>
                            {programs.map(p => (
                              <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Semester Name / Term</Label>
                        <Input required value={semesterName} onChange={e => setSemesterName(e.target.value)} placeholder="Fall 2024" className="rounded-xl"/>
                      </div>
                      <Button type="submit" className="w-full rounded-xl mt-4" disabled={createSemester.isPending}>Create Semester</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <Table>
                <TableHeader className="bg-secondary/40">
                  <TableRow>
                    <TableHead className="font-semibold text-foreground pl-6">Semester</TableHead>
                    <TableHead className="font-semibold text-foreground">Program</TableHead>
                    <TableHead className="font-semibold text-foreground">Status</TableHead>
                    <TableHead className="font-semibold text-foreground text-right pr-6">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {semesters.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No semesters found.</TableCell></TableRow>
                  ) : semesters.map(s => (
                    <TableRow key={s.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-medium pl-6">{s.name}</TableCell>
                      <TableCell className="text-muted-foreground">{programs.find(p => p.id === s.programId)?.name}</TableCell>
                      <TableCell>
                        {s.isActive ? (
                          <Badge className="bg-emerald-500 hover:bg-emerald-600 gap-1 rounded-md"><CheckCircle2 className="h-3 w-3"/> Active</Badge>
                        ) : (
                          <Badge variant="outline" className="rounded-md">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        {!s.isActive && (
                          <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs font-semibold" onClick={() => setActiveSemester.mutate(s.id)} disabled={setActiveSemester.isPending}>
                            Set Active
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            {/* PROGRAMS TAB */}
            <TabsContent value="programs" className="m-0 focus-visible:ring-0">
              <div className="p-6 flex justify-between items-center bg-white">
                <h3 className="font-semibold text-lg">Degree Programs</h3>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="gap-2 rounded-xl"><Plus className="h-4 w-4" /> Add Program</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px] rounded-2xl">
                    <DialogHeader>
                      <DialogTitle className="font-serif">Add New Program</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateProgram} className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label>Program Name</Label>
                        <Input required value={programName} onChange={e => setProgramName(e.target.value)} placeholder="B.Tech Computer Science" className="rounded-xl"/>
                      </div>
                      <Button type="submit" className="w-full rounded-xl mt-4" disabled={createProgram.isPending}>Create Program</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
              <Table>
                <TableHeader className="bg-secondary/40">
                  <TableRow>
                    <TableHead className="font-semibold text-foreground pl-6">ID</TableHead>
                    <TableHead className="font-semibold text-foreground">Program Name</TableHead>
                    <TableHead className="font-semibold text-foreground text-right pr-6">Semesters</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {programs.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">No programs found.</TableCell></TableRow>
                  ) : programs.map(p => (
                    <TableRow key={p.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-mono text-muted-foreground pl-6">PRG-{p.id}</TableCell>
                      <TableCell className="font-medium font-serif text-lg">{p.name}</TableCell>
                      <TableCell className="text-right pr-6">
                        <Badge variant="secondary" className="rounded-md">
                          {semesters.filter(s => s.programId === p.id).length} configured
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  );
}
