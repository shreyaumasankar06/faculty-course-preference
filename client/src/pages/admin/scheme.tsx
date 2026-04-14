import { useState } from "react";
import { usePrograms, useSemesters, useCourses, useCreateProgram, useCreateSemester, useCreateCourse, useUpdateCourse, useDeleteCourse, useUpdateSemester, useDeleteSemester, useUpdateProgram, useDeleteProgram, useToggleSemesters } from "@/hooks/use-api";
import type { Course, Semester, Program } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Upload, CheckCircle2, RefreshCw, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminScheme() {
  const { toast } = useToast();
  const { data: programs = [], refetch: refetchPrograms } = usePrograms();
  const { data: semesters = [], refetch: refetchSemesters } = useSemesters();
  const { data: courses = [], refetch: refetchCourses } = useCourses();

  const createProgram = useCreateProgram();
  const createSemester = useCreateSemester();
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const deleteCourse = useDeleteCourse();
  const updateSemester = useUpdateSemester();
  const deleteSemester = useDeleteSemester();
  const updateProgram = useUpdateProgram();
  const deleteProgram = useDeleteProgram();
  const toggleSemesters = useToggleSemesters();

  const [programName, setProgramName] = useState("");
  const [semesterName, setSemesterName] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [newSemesterType, setNewSemesterType] = useState("0");
  const [filterType, setFilterType] = useState<"odd" | "even" | null>(null);
  
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [courseCredits, setCourseCredits] = useState("0");
  const [courseType, setCourseType] = useState("Theory");
  const [courseSemId, setCourseSemId] = useState("");

  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editCourseCode, setEditCourseCode] = useState("");
  const [editCourseName, setEditCourseName] = useState("");
  const [editCourseCredits, setEditCourseCredits] = useState("3");
  const [editCourseType, setEditCourseType] = useState("Theory");
  const [editCourseSemId, setEditCourseSemId] = useState("");

  const openEditDialog = (c: Course) => {
    setEditingCourse(c);
    setEditCourseCode(c.courseCode);
    setEditCourseName(c.courseName);
    setEditCourseCredits(c.credits?.toString() || "0");
    setEditCourseType(c.type || "Theory");
    setEditCourseSemId(c.semesterId?.toString() || "");
  };

  const handleUpdateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if(!editingCourse || !editCourseSemId) return;
    const sem = semesters.find(s => s.id === parseInt(editCourseSemId));
    if(!sem) return;

    updateCourse.mutate({ 
      id: editingCourse.id,
      data: {
        courseCode: editCourseCode, 
        courseName: editCourseName, 
        type: editCourseType, 
        semesterId: sem.id, 
        credits: parseInt(editCourseCredits)
      }
    }, {
      onSuccess: () => setEditingCourse(null)
    });
  };

  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const handleDeleteCourse = () => {
    if(!deletingCourse) return;
    deleteCourse.mutate(deletingCourse.id, {
      onSuccess: () => setDeletingCourse(null)
    });
  };

  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [editSemesterName, setEditSemesterName] = useState("");
  const [editSemesterProgramId, setEditSemesterProgramId] = useState("");
  const [editSemesterIsActive, setEditSemesterIsActive] = useState("false");

  const openEditSemesterDialog = (s: Semester) => {
    setEditingSemester(s);
    setEditSemesterName(s.name);
    setEditSemesterProgramId(s.programId.toString());
    setEditSemesterIsActive(s.isActive ? "true" : "false");
  };

  const handleUpdateSemester = (e: React.FormEvent) => {
    e.preventDefault();
    if(!editingSemester || !editSemesterProgramId) return;

    updateSemester.mutate({ 
      id: editingSemester.id,
      data: {
        name: editSemesterName, 
        programId: parseInt(editSemesterProgramId),
        isActive: editSemesterIsActive === "true"
      }
    }, {
      onSuccess: () => setEditingSemester(null)
    });
  };

  const [deletingSemester, setDeletingSemester] = useState<Semester | null>(null);
  const handleDeleteSemester = () => {
    if(!deletingSemester) return;
    deleteSemester.mutate(deletingSemester.id, {
      onSuccess: () => setDeletingSemester(null)
    });
  };

  const [editingProgram, setEditingProgram] = useState<Program | null>(null);
  const [editProgramName, setEditProgramName] = useState("");

  const openEditProgramDialog = (p: Program) => {
    setEditingProgram(p);
    setEditProgramName(p.name);
  };

  const handleUpdateProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if(!editingProgram) return;

    updateProgram.mutate({ 
      id: editingProgram.id,
      data: { name: editProgramName }
    }, {
      onSuccess: () => setEditingProgram(null)
    });
  };

  const [deletingProgram, setDeletingProgram] = useState<Program | null>(null);
  const handleDeleteProgram = () => {
    if(!deletingProgram) return;
    deleteProgram.mutate(deletingProgram.id, {
      onSuccess: () => setDeletingProgram(null)
    });
  };

  const handleToggle = async (type: "odd" | "even") => {
    setFilterType(type);
    toggleSemesters.mutate(type);
  };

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
    createSemester.mutate({ 
      name: semesterName, 
      programId: parseInt(selectedProgramId), 
      isActive: false,
      odd_or_even: parseInt(newSemesterType)
    }, {
      onSuccess: () => { setSemesterName(""); setSelectedProgramId(""); setNewSemesterType("0"); }
    });
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if(!courseSemId) return;
    const sem = semesters.find(s => s.id === parseInt(courseSemId));
    if(!sem) return;

    createCourse.mutate({ 
      courseCode, courseName, credits: parseInt(courseCredits), type: courseType, 
      semesterId: sem.id, syllabusPath: "" 
    }, {
      onSuccess: () => { setCourseCode(""); setCourseName(""); setCourseCredits("3"); setCourseSemId(""); }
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
                              <SelectItem value="Theory">Theory</SelectItem>
                              <SelectItem value="Lab">Lab</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Course Name</Label>
                        <Input required value={courseName} onChange={e => setCourseName(e.target.value)} placeholder="Data Structures" className="rounded-xl"/>
                      </div>
                      <div className="space-y-2">
                        <Label>Credits</Label>
                        <Input type="number" required value={courseCredits} onChange={e => setCourseCredits(e.target.value)} className="rounded-xl"/>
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
                    <TableHead className="font-semibold text-foreground">Credits</TableHead>
                    <TableHead className="font-semibold text-foreground">Type</TableHead>
                    <TableHead className="font-semibold text-foreground">Program & Semester</TableHead>
                    <TableHead className="font-semibold text-foreground text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No courses found. Create one to get started.</TableCell></TableRow>
                  ) : courses.map(c => (
                    <TableRow key={c.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-mono font-medium pl-6">{c.courseCode}</TableCell>
                      <TableCell className="font-medium">{c.courseName}</TableCell>
                      <TableCell>{c.credits}</TableCell>
                      <TableCell>
                        <Badge variant={c.type === 'Theory' ? 'default' : 'secondary'} className="rounded-md font-semibold tracking-wide">
                          {c.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {programs.find(p => p.id === c.programId)?.name} • {semesters.find(s => s.id === c.semesterId)?.name}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => openEditDialog(c)} title="Edit Course">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingCourse(c)} title="Delete Course">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* EDIT COURSE DIALOG */}
              <Dialog open={!!editingCourse} onOpenChange={(open) => !open && setEditingCourse(null)}>
                <DialogContent className="sm:max-w-[425px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif">Edit Course</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleUpdateCourse} className="space-y-4 pt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Course Code</Label>
                        <Input required value={editCourseCode} onChange={e => setEditCourseCode(e.target.value)} placeholder="CS101" className="rounded-xl"/>
                      </div>
                      <div className="space-y-2">
                        <Label>Type</Label>
                        <Select value={editCourseType} onValueChange={setEditCourseType}>
                          <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Theory">Theory</SelectItem>
                            <SelectItem value="Lab">Lab</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Course Name</Label>
                      <Input required value={editCourseName} onChange={e => setEditCourseName(e.target.value)} placeholder="Data Structures" className="rounded-xl"/>
                    </div>
                    <div className="space-y-2">
                      <Label>Credits</Label>
                      <Input type="number" required value={editCourseCredits} onChange={e => setEditCourseCredits(e.target.value)} className="rounded-xl"/>
                    </div>
                    <div className="space-y-2">
                      <Label>Assign to Semester</Label>
                      <Select value={editCourseSemId} onValueChange={setEditCourseSemId} required>
                        <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select semester..." /></SelectTrigger>
                        <SelectContent>
                          {semesters.map(s => (
                            <SelectItem key={s.id} value={s.id.toString()}>{programs.find(p=>p.id===s.programId)?.name} - {s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" className="w-full rounded-xl mt-4" disabled={updateCourse.isPending}>Update Course</Button>
                  </form>
                </DialogContent>
              </Dialog>

              {/* DELETE COURSE DIALOG */}
              <Dialog open={!!deletingCourse} onOpenChange={(open) => !open && setDeletingCourse(null)}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif text-destructive">Delete Course</DialogTitle>
                  </DialogHeader>
                  <div className="py-2">
                    <p>Are you sure you want to delete the course <strong>{deletingCourse?.courseCode} - {deletingCourse?.courseName}</strong>?</p>
                    <p className="text-sm text-muted-foreground mt-2">This action cannot be undone.</p>
                  </div>
                  <div className="flex justify-end gap-3 mt-4 w-full">
                    <Button type="button" variant="outline" onClick={() => setDeletingCourse(null)} className="rounded-xl flex-1">Cancel</Button>
                    <Button type="button" variant="destructive" onClick={handleDeleteCourse} disabled={deleteCourse.isPending} className="rounded-xl flex-1">Confirm Delete</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </TabsContent>

            {/* SEMESTERS TAB */}
            <TabsContent value="semesters" className="m-0 focus-visible:ring-0">
              <div className="p-6 flex justify-between items-center bg-white">
                <div className="flex items-center gap-6">
                  <h3 className="font-semibold text-lg">Academic Semesters</h3>
                  <div className="flex bg-secondary/30 p-1 rounded-full border border-border">
                    <button
                      onClick={() => handleToggle("odd")}
                      disabled={toggleSemesters.isPending}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                        filterType === "odd"
                          ? "bg-blue-600 text-white shadow-md"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Odd Semester
                    </button>
                    <button
                      onClick={() => handleToggle("even")}
                      disabled={toggleSemesters.isPending}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                        filterType === "even"
                          ? "bg-blue-600 text-white shadow-md"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Even Semester
                    </button>
                    {filterType && (
                      <button
                        onClick={() => setFilterType(null)}
                        className="px-3 py-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors ml-1"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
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
                        <Label>Type</Label>
                        <Select value={newSemesterType} onValueChange={setNewSemesterType}>
                          <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="0">Odd Semester</SelectItem>
                            <SelectItem value="1">Even Semester</SelectItem>
                          </SelectContent>
                        </Select>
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
                  ) : semesters
                      .filter(sem => {
                        if (filterType === null) return true;
                        if (filterType === "odd") return sem.odd_or_even === 0;
                        if (filterType === "even") return sem.odd_or_even === 1;
                        return true;
                      })
                      .map(s => (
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
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => openEditSemesterDialog(s)} title="Edit Semester">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingSemester(s)} title="Delete Semester">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* EDIT SEMESTER DIALOG */}
              <Dialog open={!!editingSemester} onOpenChange={(open) => !open && setEditingSemester(null)}>
                <DialogContent className="sm:max-w-[425px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif">Edit Semester</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleUpdateSemester} className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label>Program</Label>
                      <Select value={editSemesterProgramId} onValueChange={setEditSemesterProgramId} required>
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
                      <Input required value={editSemesterName} onChange={e => setEditSemesterName(e.target.value)} placeholder="Fall 2024" className="rounded-xl"/>
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select value={editSemesterIsActive} onValueChange={setEditSemesterIsActive}>
                        <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="true">Active</SelectItem>
                          <SelectItem value="false">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" className="w-full rounded-xl mt-4" disabled={updateSemester.isPending}>Update Semester</Button>
                  </form>
                </DialogContent>
              </Dialog>

              {/* DELETE SEMESTER DIALOG */}
              <Dialog open={!!deletingSemester} onOpenChange={(open) => !open && setDeletingSemester(null)}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif text-destructive">Delete Semester</DialogTitle>
                  </DialogHeader>
                  <div className="py-2">
                    <p>Are you sure you want to delete the semester <strong>{deletingSemester?.name}</strong>?</p>
                    <p className="text-sm text-muted-foreground mt-2">This action cannot be undone and will permanently remove this semester.</p>
                  </div>
                  <div className="flex justify-end gap-3 mt-4 w-full">
                    <Button type="button" variant="outline" onClick={() => setDeletingSemester(null)} className="rounded-xl flex-1">Cancel</Button>
                    <Button type="button" variant="destructive" onClick={handleDeleteSemester} disabled={deleteSemester.isPending} className="rounded-xl flex-1">Confirm Delete</Button>
                  </div>
                </DialogContent>
              </Dialog>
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
                    <TableHead className="font-semibold text-foreground">Semesters</TableHead>
                    <TableHead className="font-semibold text-foreground text-right pr-6">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {programs.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No programs found.</TableCell></TableRow>
                  ) : programs.map(p => (
                    <TableRow key={p.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-mono text-muted-foreground pl-6">PRG-{p.id}</TableCell>
                      <TableCell className="font-medium font-serif text-lg">{p.name}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="rounded-md">
                          {semesters.filter(s => s.programId === p.id).length} configured
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => openEditProgramDialog(p)} title="Edit Program">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingProgram(p)} title="Delete Program">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* EDIT PROGRAM DIALOG */}
              <Dialog open={!!editingProgram} onOpenChange={(open) => !open && setEditingProgram(null)}>
                <DialogContent className="sm:max-w-[425px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif">Edit Program</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleUpdateProgram} className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label>Program Name</Label>
                      <Input required value={editProgramName} onChange={e => setEditProgramName(e.target.value)} placeholder="B.Tech Computer Science" className="rounded-xl"/>
                    </div>
                    <Button type="submit" className="w-full rounded-xl mt-4" disabled={updateProgram.isPending}>Update Program</Button>
                  </form>
                </DialogContent>
              </Dialog>

              {/* DELETE PROGRAM DIALOG */}
              <Dialog open={!!deletingProgram} onOpenChange={(open) => !open && setDeletingProgram(null)}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif text-destructive">Delete Program</DialogTitle>
                  </DialogHeader>
                  <div className="py-2">
                    <p>Are you sure you want to delete the program <strong>{deletingProgram?.name}</strong>?</p>
                    {semesters.filter(s => s.programId === deletingProgram?.id).length > 0 && (
                      <p className="text-sm text-destructive font-semibold mt-2">Warning: This program has associated semesters. Deleting it will fail if they are not removed first.</p>
                    )}
                    <p className="text-sm text-muted-foreground mt-2">This action cannot be undone.</p>
                  </div>
                  <div className="flex justify-end gap-3 mt-4 w-full">
                    <Button type="button" variant="outline" onClick={() => setDeletingProgram(null)} className="rounded-xl flex-1">Cancel</Button>
                    <Button type="button" variant="destructive" onClick={handleDeleteProgram} disabled={deleteProgram.isPending} className="rounded-xl flex-1">Confirm Delete</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  );
}
