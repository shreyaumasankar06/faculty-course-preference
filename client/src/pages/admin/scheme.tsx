import { useState } from "react";
import { usePrograms, useSemesters, useCourses, useCreateProgram, useCreateSemester, useCreateCourse, useUpdateCourse, useDeleteCourse, useUpdateSemester, useDeleteSemester, useUpdateProgram, useDeleteProgram, useToggleSemesters, useVerifyPassword, useElectives, useCreateElective, useUpdateElective, useDeleteElective, useToggleElective } from "@/hooks/use-api";
import { supabase, getPublicUrl } from "@/lib/supabase";
import type { Course, Semester, Program, Elective } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Upload, CheckCircle2, RefreshCw, Pencil, Trash2, Search, Eye, EyeOff } from "lucide-react";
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
  const verifyPassword = useVerifyPassword();

  const { data: electivesData = [], refetch: refetchElectives } = useElectives();
  const createElective = useCreateElective();
  const updateElective = useUpdateElective();
  const deleteElective = useDeleteElective();
  const toggleElective = useToggleElective();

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
  const [courseFile, setCourseFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [isAddSemesterOpen, setIsAddSemesterOpen] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [togglePassword, setTogglePassword] = useState("");
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [showTogglePassword, setShowTogglePassword] = useState(false);
  const [pendingToggleType, setPendingToggleType] = useState<"odd" | "even" | null>(null);

  const [courseSearch, setCourseSearch] = useState("");
  const [courseTypeFilter, setCourseTypeFilter] = useState("ALL");
  const [courseProgFilter, setCourseProgFilter] = useState("ALL");

  const [semSearch, setSemSearch] = useState("");
  const [semTypeFilter, setSemTypeFilter] = useState("ALL");

  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [editCourseCode, setEditCourseCode] = useState("");
  const [editCourseName, setEditCourseName] = useState("");
  const [editCourseCredits, setEditCourseCredits] = useState("3");
  const [editCourseType, setEditCourseType] = useState("Theory");
  const [editCourseSemId, setEditCourseSemId] = useState("");
  const [editCourseFile, setEditCourseFile] = useState<File | null>(null);
  const editFileDisplay = editCourseFile ?
    <p className="text-xs text-muted-foreground">Selected: {editCourseFile.name}</p> :
    (!editingCourse?.syllabusPath ? <p className="text-xs text-muted-foreground">No file chosen</p> : null);

  // Elective State
  const [elecCode, setElecCode] = useState("");
  const [elecName, setElecName] = useState("");
  const [elecCredits, setElecCredits] = useState("3");
  const [elecFile, setElecFile] = useState<File | null>(null);
  const [elecSearch, setElecSearch] = useState("");
  const [isAddElecOpen, setIsAddElecOpen] = useState(false);
  const [editingElec, setEditingElec] = useState<Elective | null>(null);
  const [deletingElec, setDeletingElec] = useState<Elective | null>(null);
  const [elecStatusFilter, setElecStatusFilter] = useState("ALL");
  const [activatingElec, setActivatingElec] = useState<Elective | null>(null);

  const [editElecCode, setEditElecCode] = useState("");
  const [editElecName, setEditElecName] = useState("");
  const [editElecCredits, setEditElecCredits] = useState("3");
  const [editElecFile, setEditElecFile] = useState<File | null>(null);

  const openEditDialog = (c: Course) => {
    setEditingCourse(c);
    setEditCourseCode(c.courseCode);
    setEditCourseName(c.courseName);
    setEditCourseCredits(c.credits?.toString() || "0");
    setEditCourseType(c.type || "Theory");
    setEditCourseSemId(c.semesterId?.toString() || "");
    setEditCourseFile(null);
  };

  const uploadSyllabus = async (file: File): Promise<string | null> => {
    try {
      setIsUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `course-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError, data } = await supabase.storage
        .from('course-pdfs')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      return data.path;
    } catch (error: any) {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload syllabus PDF",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse || !editCourseSemId) return;
    const sem = semesters.find(s => s.id === parseInt(editCourseSemId));
    if (!sem) return;

    let syllabusPath = editingCourse.syllabusPath;
    if (editCourseFile) {
      const uploadedPath = await uploadSyllabus(editCourseFile);
      if (!uploadedPath) return; // Error toast already shown
      syllabusPath = uploadedPath;
    }

    updateCourse.mutate({
      id: editingCourse.id,
      data: {
        courseCode: editCourseCode,
        courseName: editCourseName,
        type: editCourseType,
        semesterId: sem.id,
        credits: parseInt(editCourseCredits),
        syllabusPath: syllabusPath || ""
      }
    }, {
      onSuccess: () => {
        setEditingCourse(null);
        setEditCourseFile(null);
        toast({ title: "Course updated", description: "The course has been successfully modified." });
      }
    });
  };

  const handleDeleteCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingCourse || !deletePassword) return;
    deleteCourse.mutate({
      id: deletingCourse.id,
      adminPassword: deletePassword
    }, {
      onSuccess: () => {
        setDeletingCourse(null);
        setDeletePassword("");
        setShowDeletePassword(false);
        toast({ title: "Course deleted", description: "The course has been successfully removed." });
      },
      onError: (err: any) => {
        toast({
          title: "Deletion failed",
          description: err.message || "Incorrect password or error occurred",
          variant: "destructive"
        });
      }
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
    if (!editingSemester || !editSemesterProgramId) return;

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
  const handleDeleteSemester = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingSemester || !deletePassword) return;
    deleteSemester.mutate({
      id: deletingSemester.id,
      adminPassword: deletePassword
    }, {
      onSuccess: () => {
        setDeletingSemester(null);
        setDeletePassword("");
        setShowDeletePassword(false);
        toast({ title: "Semester deleted", description: "The semester has been successfully removed." });
      },
      onError: (err: any) => {
        toast({
          title: "Deletion failed",
          description: err.message || "Incorrect password or error occurred",
          variant: "destructive"
        });
      }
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
    if (!editingProgram) return;

    updateProgram.mutate({
      id: editingProgram.id,
      data: { name: editProgramName }
    }, {
      onSuccess: () => setEditingProgram(null)
    });
  };

  const [deletingProgram, setDeletingProgram] = useState<Program | null>(null);
  const handleDeleteProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingProgram || !deletePassword) return;
    deleteProgram.mutate({
      id: deletingProgram.id,
      adminPassword: deletePassword
    }, {
      onSuccess: () => {
        setDeletingProgram(null);
        setDeletePassword("");
        setShowDeletePassword(false);
        toast({ title: "Program deleted", description: "The program has been successfully removed." });
      },
      onError: (err: any) => {
        toast({
          title: "Deletion failed",
          description: err.message || "Incorrect password or error occurred",
          variant: "destructive"
        });
      }
    });
  };

  const filteredCourses = courses.filter(c => {
    const matchSearch = c.courseCode.toLowerCase().includes(courseSearch.toLowerCase()) ||
      c.courseName.toLowerCase().includes(courseSearch.toLowerCase());
    const matchType = courseTypeFilter === "ALL" || c.type === courseTypeFilter;
    const matchProg = courseProgFilter === "ALL" || c.programId.toString() === courseProgFilter;
    return matchSearch && matchType && matchProg;
  });

  const filteredSemesters = semesters.filter(s => {
    const prog = programs.find(p => p.id === s.programId);
    const matchSearch = prog?.name.toLowerCase().includes(semSearch.toLowerCase()) ||
      s.name.toLowerCase().includes(semSearch.toLowerCase());
    const matchType = semTypeFilter === "ALL" || s.odd_or_even?.toString() === semTypeFilter;
    return matchSearch && matchType;
  });

  const handleToggleSemesters = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingToggleType || !togglePassword) return;

    verifyPassword.mutate({ password: togglePassword }, {
      onSuccess: (data) => {
        if (data.valid) {
          toggleSemesters.mutate(pendingToggleType, {
            onSuccess: () => {
              setPendingToggleType(null);
              setTogglePassword("");
              setShowTogglePassword(false);
              toast({
                title: "Semesters Updated",
                description: `All ${pendingToggleType} semesters have been activated.`
              });
            }
          });
        } else {
          toast({ title: "Invalid Password", description: "Incorrect admin password.", variant: "destructive" });
        }
      }
    });
  };

  const handleStartToggle = (type: "odd" | "even") => {
    setPendingToggleType(type);
  };

  const handleRefresh = () => {
    // Refresh all scheme-related lists together.
    void Promise.all([refetchPrograms(), refetchSemesters(), refetchCourses(), refetchElectives()]);
  };

  const handleCreateProgram = (e: React.FormEvent) => {
    e.preventDefault();
    createProgram.mutate({ name: programName }, {
      onSuccess: () => setProgramName("")
    });
  };

  const handleCreateSemester = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgramId) return;
    createSemester.mutate({
      name: semesterName,
      programId: parseInt(selectedProgramId),
      isActive: false,
      odd_or_even: parseInt(newSemesterType)
    }, {
      onSuccess: () => {
        setSemesterName("");
        setSelectedProgramId("");
        setNewSemesterType("0");
        setIsAddSemesterOpen(false);
      }
    });
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseSemId) return;
    const sem = semesters.find(s => s.id === parseInt(courseSemId));
    if (!sem) return;

    let syllabusPath = "";
    if (courseFile) {
      const uploadedPath = await uploadSyllabus(courseFile);
      if (!uploadedPath) return; // Error toast already shown
      syllabusPath = uploadedPath;
    }

    createCourse.mutate({
      courseCode, courseName, credits: parseInt(courseCredits), type: courseType,
      semesterId: sem.id, syllabusPath
    }, {
      onSuccess: () => {
        setCourseCode("");
        setCourseName("");
        setCourseCredits("3");
        setCourseSemId("");
        setCourseFile(null);
        setIsAddCourseOpen(false);
        toast({ title: "Course created", description: "New course has been added successfully." });
      }
    });
  };

  const handleCreateElective = async (e: React.FormEvent) => {
    e.preventDefault();
    let syllabusPath = "";
    if (elecFile) {
      const uploadedPath = await uploadSyllabus(elecFile);
      if (!uploadedPath) return; // Error toast already shown
      syllabusPath = uploadedPath;
    }

    createElective.mutate({
      courseCode: elecCode,
      courseName: elecName,
      credits: parseInt(elecCredits),
      syllabusPath,
      isActive: false
    }, {
      onSuccess: () => {
        setElecCode("");
        setElecName("");
        setElecCredits("3");
        setElecFile(null);
        setIsAddElecOpen(false);
      }
    });
  };

  const handleUpdateElective = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingElec) return;

    let syllabusPath = editingElec.syllabusPath;
    if (editElecFile) {
      const uploadedPath = await uploadSyllabus(editElecFile);
      if (!uploadedPath) return;
      syllabusPath = uploadedPath;
    }

    updateElective.mutate({
      id: editingElec.id,
      data: {
        courseCode: editElecCode,
        courseName: editElecName,
        credits: parseInt(editElecCredits),
        syllabusPath: syllabusPath || ""
      }
    }, {
      onSuccess: () => {
        setEditingElec(null);
        setEditElecFile(null);
      }
    });
  };

  const openEditElecDialog = (e: Elective) => {
    setEditingElec(e);
    setEditElecCode(e.courseCode);
    setEditElecName(e.courseName);
    setEditElecCredits(e.credits.toString());
    setEditElecFile(null);
  };

  const handleDeleteElective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletingElec || !deletePassword) return;

    verifyPassword.mutate({ password: deletePassword }, {
      onSuccess: (data) => {
        if (data.valid) {
          deleteElective.mutate(deletingElec.id, {
            onSuccess: () => {
              setDeletingElec(null);
              setDeletePassword("");
              setShowDeletePassword(false);
            }
          });
        } else {
          toast({ title: "Invalid Password", variant: "destructive" });
        }
      }
    });
  };

  const handleToggleElective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activatingElec) return;

    toggleElective.mutate(activatingElec.id, {
      onSuccess: () => {
        setActivatingElec(null);
        toast({ title: "Status updated", description: `Elective is now ${!activatingElec.isActive ? 'active' : 'inactive'}.` });
      },
      onError: (err: any) => {
        toast({ title: "Update failed", description: err.message || "Failed to update status", variant: "destructive" });
      }
    });
  };

  const filteredElectives = electivesData.filter(e => {
    return e.courseCode.toLowerCase().includes(elecSearch.toLowerCase()) ||
      e.courseName.toLowerCase().includes(elecSearch.toLowerCase());
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-serif font-bold text-foreground">Subject Scheme</h2>
          <p className="text-muted-foreground mt-1">Manage academic structures and curriculum</p>
        </div>
        <div className="flex items-center gap-2">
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
              <TabsTrigger value="electives" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary rounded-none px-2 text-base">Electives</TabsTrigger>
              <TabsTrigger value="semesters" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary rounded-none px-2 text-base">Semesters</TabsTrigger>
              <TabsTrigger value="programs" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:text-primary rounded-none px-2 text-base">Programs</TabsTrigger>
            </TabsList>
          </div>

          <CardContent className="p-0">
            {/* COURSES TAB */}
            <TabsContent value="courses" className="m-0 focus-visible:ring-0">
              <div className="p-6 border-b bg-white flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-lg">Course Directory</h3>
                  <Dialog open={isAddCourseOpen} onOpenChange={setIsAddCourseOpen}>
                    <DialogTrigger asChild>
                      <Button className="gap-2 rounded-xl" onClick={() => setIsAddCourseOpen(true)}><Plus className="h-4 w-4" /> Add Course</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px] rounded-2xl">
                      <DialogHeader>
                        <DialogTitle className="font-serif">Add New Course</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleCreateCourse} className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Course Code</Label>
                            <Input required value={courseCode} onChange={e => setCourseCode(e.target.value)} placeholder="CS101" className="rounded-xl" />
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
                          <Input required value={courseName} onChange={e => setCourseName(e.target.value)} placeholder="Data Structures" className="rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label>Credits (0-4)</Label>
                          <Input type="number" required min="0" max="4" value={courseCredits} onChange={e => setCourseCredits(e.target.value)} className="rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label>Assign to Semester</Label>
                          <Select value={courseSemId} onValueChange={setCourseSemId} required>
                            <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select semester..." /></SelectTrigger>
                            <SelectContent>
                              {semesters.map(s => (
                                <SelectItem key={s.id} value={s.id.toString()}>{programs.find(p => p.id === s.programId)?.name} - {s.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Syllabus (PDF)</Label>
                          <div className="flex gap-2">
                            <Input
                              type="file"
                              accept="application/pdf"
                              onChange={e => setCourseFile(e.target.files?.[0] || null)}
                              className="rounded-xl flex-1"
                            />
                            {courseFile && (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setPreviewPdfUrl(URL.createObjectURL(courseFile))}
                                className="rounded-xl"
                              >
                                Preview
                              </Button>
                            )}
                          </div>
                          {courseFile && <p className="text-xs text-muted-foreground">Selected: {courseFile.name}</p>}
                        </div>
                        <Button type="submit" className="w-full rounded-xl mt-4" disabled={createCourse.isPending || isUploading}>
                          {isUploading ? "Uploading PDF..." : "Create Course"}
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search courses..."
                      value={courseSearch}
                      onChange={e => setCourseSearch(e.target.value)}
                      className="pl-9 rounded-xl h-10 border-border/50"
                    />
                  </div>
                  <Select value={courseTypeFilter} onValueChange={setCourseTypeFilter}>
                    <SelectTrigger className="w-full md:w-[150px] rounded-xl h-10">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Types</SelectItem>
                      <SelectItem value="Theory">Theory</SelectItem>
                      <SelectItem value="Lab">Lab</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={courseProgFilter} onValueChange={setCourseProgFilter}>
                    <SelectTrigger className="w-full md:w-[200px] rounded-xl h-10">
                      <SelectValue placeholder="Program" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Programs</SelectItem>
                      {programs.map(p => (
                        <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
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
                  {filteredCourses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">No courses found.</td>
                    </tr>
                  ) : (
                    filteredCourses.map((c) => (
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
                    ))
                  )}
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
                        <Input required value={editCourseCode} onChange={e => setEditCourseCode(e.target.value)} placeholder="CS101" className="rounded-xl" />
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
                      <Input required value={editCourseName} onChange={e => setEditCourseName(e.target.value)} placeholder="Data Structures" className="rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label>Credits (0-4)</Label>
                      <Input type="number" required min="0" max="4" value={editCourseCredits} onChange={e => setEditCourseCredits(e.target.value)} className="rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label>Assign to Semester</Label>
                      <Select value={editCourseSemId} onValueChange={setEditCourseSemId} required>
                        <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select semester..." /></SelectTrigger>
                        <SelectContent>
                          {semesters.map(s => (
                            <SelectItem key={s.id} value={s.id.toString()}>{programs.find(p => p.id === s.programId)?.name} - {s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Syllabus (PDF - optional update)</Label>
                      <div className="flex gap-2">
                        <Input
                          type="file"
                          accept="application/pdf"
                          onChange={e => setEditCourseFile(e.target.files?.[0] || null)}
                          className="rounded-xl flex-1"
                        />
                        {(editCourseFile || editingCourse?.syllabusPath) && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPreviewPdfUrl(editCourseFile ? URL.createObjectURL(editCourseFile) : getPublicUrl(editingCourse?.syllabusPath || ""))}
                            className="rounded-xl"
                          >
                            Preview
                          </Button>
                        )}
                      </div>
                      {editFileDisplay}
                      {editingCourse?.syllabusPath && !editCourseFile && (
                        <p className="text-xs text-emerald-600 font-medium">Currently: {editingCourse.syllabusPath.split('/').pop()?.split('-').slice(2).join('-') || "Syllabus uploaded"}</p>
                      )}
                    </div>
                    <Button type="submit" className="w-full rounded-xl mt-4" disabled={updateCourse.isPending || isUploading}>
                      {isUploading ? "Uploading PDF..." : "Update Course"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              {/* DELETE COURSE DIALOG */}
              <Dialog open={!!deletingCourse} onOpenChange={(open) => !open && (setDeletingCourse(null), setDeletePassword(""), setShowDeletePassword(false))}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif text-destructive">Delete Course</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleDeleteCourse} className="space-y-4">
                    <div className="py-2">
                      <p>Are you sure you want to delete the course <strong>{deletingCourse?.courseCode} - {deletingCourse?.courseName}</strong>?</p>
                      <p className="text-sm text-muted-foreground mt-2">This action requires your admin password to confirm.</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Admin Password</Label>
                      <div className="relative">
                        <Input
                          type={showDeletePassword ? "text" : "password"}
                          required
                          value={deletePassword}
                          onChange={e => setDeletePassword(e.target.value)}
                          placeholder="Enter your password"
                          className="rounded-xl pr-10"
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
                    <div className="flex justify-end gap-3 mt-4 w-full">
                      <Button type="button" variant="outline" onClick={() => setDeletingCourse(null)} className="rounded-xl flex-1">Cancel</Button>
                      <Button type="submit" variant="destructive" disabled={deleteCourse.isPending} className="rounded-xl flex-1">Confirm Delete</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              {/* PDF PREVIEW DIALOG */}
              <Dialog open={!!previewPdfUrl} onOpenChange={(open) => !open && setPreviewPdfUrl(null)}>
                <DialogContent className="sm:max-w-[800px] h-[80vh] rounded-2xl p-0 overflow-hidden">
                  <iframe src={previewPdfUrl || ""} className="w-full h-full border-none" title="PDF Preview" />
                </DialogContent>
              </Dialog>
            </TabsContent>
            {/* ELECTIVES TAB */}
            <TabsContent value="electives" className="m-0 focus-visible:ring-0">
              <div className="p-6 border-b bg-white flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-lg">Elective Catalog</h3>
                  <Dialog open={isAddElecOpen} onOpenChange={setIsAddElecOpen}>
                    <DialogTrigger asChild>
                      <Button className="gap-2 rounded-xl" onClick={() => setIsAddElecOpen(true)}><Plus className="h-4 w-4" /> Add Elective</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px] rounded-2xl">
                      <DialogHeader>
                        <DialogTitle className="font-serif">Add New Elective</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleCreateElective} className="space-y-4 pt-4">
                        <div className="space-y-2">
                          <Label>Course Code</Label>
                          <Input required value={elecCode} onChange={e => setElecCode(e.target.value)} placeholder="EL001" className="rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label>Course Name</Label>
                          <Input required value={elecName} onChange={e => setElecName(e.target.value)} placeholder="Advanced Machine Learning" className="rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label>Credits</Label>
                          <Input type="number" required min="1" max="4" value={elecCredits} onChange={e => setElecCredits(e.target.value)} className="rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label>Syllabus (PDF)</Label>
                          <div className="flex gap-2">
                            <Input
                              type="file"
                              accept="application/pdf"
                              onChange={e => setElecFile(e.target.files?.[0] || null)}
                              className="rounded-xl flex-1"
                            />
                          </div>
                          {elecFile && <p className="text-xs text-muted-foreground">Selected: {elecFile.name}</p>}
                        </div>
                        <Button type="submit" className="w-full rounded-xl mt-4" disabled={createElective.isPending || isUploading}>
                          {isUploading ? "Uploading PDF..." : "Create Elective"}
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search electives..."
                      value={elecSearch}
                      onChange={e => setElecSearch(e.target.value)}
                      className="pl-9 rounded-xl h-10 border-border/50"
                    />
                  </div>
                </div>
              </div>

              <Table>
                <TableHeader className="bg-secondary/40">
                  <TableRow>
                    <TableHead className="font-semibold text-foreground pl-6">Code & Name</TableHead>
                    <TableHead className="font-semibold text-foreground text-center">Credits</TableHead>
                    <TableHead className="font-semibold text-foreground text-center">Status</TableHead>
                    <TableHead className="font-semibold text-foreground text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredElectives.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No electives found.</TableCell></TableRow>
                  ) : filteredElectives.map(e => (
                    <TableRow key={e.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="pl-6">
                        <div className="flex flex-col">
                          <span className="font-mono text-sm text-primary font-bold">{e.courseCode}</span>
                          <span className="font-medium text-foreground">{e.courseName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="rounded-md">{e.credits} Credits</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {e.isActive ? (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none rounded-md px-3">Active</Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-muted text-muted-foreground rounded-md px-3 font-normal">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`h-8 w-8 ${e.isActive ? 'text-emerald-600 hover:bg-emerald-50' : 'text-amber-600 hover:bg-amber-50'}`}
                            onClick={() => setActivatingElec(e)}
                            title={e.isActive ? "Deactivate Elective" : "Activate Elective"}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => openEditElecDialog(e)} title="Edit Elective">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingElec(e)} title="Delete Elective">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* EDIT ELECTIVE DIALOG */}
              <Dialog open={!!editingElec} onOpenChange={(open) => !open && setEditingElec(null)}>
                <DialogContent className="sm:max-w-[425px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif">Edit Elective</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleUpdateElective} className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label>Course Code</Label>
                      <Input required value={editElecCode} onChange={e => setEditElecCode(e.target.value)} className="rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label>Course Name</Label>
                      <Input required value={editElecName} onChange={e => setEditElecName(e.target.value)} className="rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label>Credits</Label>
                      <Input type="number" required min="1" max="4" value={editElecCredits} onChange={e => setEditElecCredits(e.target.value)} className="rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label>Syllabus (PDF - optional update)</Label>
                      <div className="flex gap-2">
                        <Input
                          type="file"
                          accept="application/pdf"
                          onChange={e => setEditElecFile(e.target.files?.[0] || null)}
                          className="rounded-xl flex-1"
                        />
                        {(editElecFile || editingElec?.syllabusPath) && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPreviewPdfUrl(editElecFile ? URL.createObjectURL(editElecFile) : getPublicUrl(editingElec?.syllabusPath || ""))}
                            className="rounded-xl"
                          >
                            Preview
                          </Button>
                        )}
                      </div>
                    </div>
                    <Button type="submit" className="w-full rounded-xl mt-4" disabled={updateElective.isPending || isUploading}>
                      {isUploading ? "Uploading PDF..." : "Update Elective"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              {/* TOGGLE ELECTIVE ACTIVATION DIALOG */}
              <Dialog open={!!activatingElec} onOpenChange={(open) => !open && setActivatingElec(null)}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif">Confirm {activatingElec?.isActive ? 'Deactivation' : 'Activation'}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleToggleElective} className="space-y-4 pt-2">
                    <p className="text-sm text-muted-foreground">
                      Are you sure you want to <strong>{activatingElec?.isActive ? 'deactivate' : 'activate'}</strong> the elective <strong>{activatingElec?.courseCode}</strong>?
                    </p>
                    <div className="grid grid-cols-2 gap-3 mt-4">
                      <Button type="button" variant="outline" onClick={() => setActivatingElec(null)} className="rounded-xl">Cancel</Button>
                      <Button type="submit" className="rounded-xl shadow-md shadow-primary/20 hover:-translate-y-0.5 transition-transform" disabled={toggleElective.isPending}>
                        {toggleElective.isPending ? "Updating..." : "Confirm"}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              {/* DELETE ELECTIVE DIALOG */}
              <Dialog open={!!deletingElec} onOpenChange={(open) => !open && (setDeletingElec(null), setDeletePassword(""), setShowDeletePassword(false))}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif text-destructive">Delete Elective</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleDeleteElective} className="space-y-4">
                    <div className="py-2">
                      <p>Are you sure you want to delete the elective <strong>{deletingElec?.courseCode} - {deletingElec?.courseName}</strong>?</p>
                      <p className="text-sm text-muted-foreground mt-2">This action requires your admin password to confirm.</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Admin Password</Label>
                      <div className="relative">
                        <Input
                          type={showDeletePassword ? "text" : "password"}
                          required
                          value={deletePassword}
                          onChange={e => setDeletePassword(e.target.value)}
                          placeholder="Enter password"
                          className="rounded-xl pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowDeletePassword(!showDeletePassword)}
                          className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-end gap-3 mt-4 w-full">
                      <Button type="button" variant="outline" onClick={() => setDeletingElec(null)} className="rounded-xl flex-1">Cancel</Button>
                      <Button type="submit" variant="destructive" disabled={deleteElective.isPending} className="rounded-xl flex-1">Delete</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </TabsContent>


            {/* SEMESTERS TAB */}
            <TabsContent value="semesters" className="m-0 focus-visible:ring-0">
              <div className="p-6 border-b bg-white flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-lg">Academic Semesters</h3>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="gap-2 rounded-xl border-primary text-primary hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={() => handleStartToggle("odd")}
                      disabled={semesters.filter(s => s.odd_or_even === 0).length > 0 && semesters.filter(s => s.odd_or_even === 0).every(s => s.isActive)}
                    >
                      <RefreshCw className="h-4 w-4" /> Activate Odd Semesters
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-2 rounded-xl border-emerald-600 text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={() => handleStartToggle("even")}
                      disabled={semesters.filter(s => s.odd_or_even === 1).length > 0 && semesters.filter(s => s.odd_or_even === 1).every(s => s.isActive)}
                    >
                      <RefreshCw className="h-4 w-4" /> Activate Even Semesters
                    </Button>
                    <Dialog open={isAddSemesterOpen} onOpenChange={setIsAddSemesterOpen}>
                      <DialogTrigger asChild>
                        <Button className="gap-2 rounded-xl" onClick={() => setIsAddSemesterOpen(true)}><Plus className="h-4 w-4" /> Add Semester</Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[425px] rounded-2xl">
                        <DialogHeader>
                          <DialogTitle className="font-serif">Add New Semester</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleCreateSemester} className="space-y-4 pt-4">
                          <div className="space-y-2">
                            <Label>Semester Name</Label>
                            <Input required value={semesterName} onChange={e => setSemesterName(e.target.value)} placeholder="Semester 1" className="rounded-xl" />
                          </div>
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
                </div>

                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search semesters or programs..."
                      value={semSearch}
                      onChange={e => setSemSearch(e.target.value)}
                      className="pl-9 rounded-xl h-10 border-border/50"
                    />
                  </div>
                  <Select value={semTypeFilter} onValueChange={setSemTypeFilter}>
                    <SelectTrigger className="w-full md:w-[180px] rounded-xl h-10">
                      <SelectValue placeholder="Sem Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Types</SelectItem>
                      <SelectItem value="0">Odd Semesters</SelectItem>
                      <SelectItem value="1">Even Semesters</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Table>
                <TableHeader className="bg-secondary/40">
                  <TableRow>
                    <TableHead className="font-semibold text-foreground pl-6">Program</TableHead>
                    <TableHead className="font-semibold text-foreground">Semester</TableHead>
                    <TableHead className="font-semibold text-foreground text-center">Type</TableHead>
                    <TableHead className="font-semibold text-foreground text-center">Status</TableHead>
                    <TableHead className="font-semibold text-foreground text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSemesters.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No semesters found.</TableCell></TableRow>
                  ) : filteredSemesters.map(s => (
                    <TableRow key={s.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="pl-6">{programs.find(p => p.id === s.programId)?.name}</TableCell>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="rounded-md capitalize">{s.odd_or_even === 0 ? "Odd" : "Even"}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {s.isActive ? (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none rounded-md px-3">Active</Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-muted text-muted-foreground rounded-md px-3 font-normal">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => openEditSemesterDialog(s)} title="Edit Semester">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeletingSemester(s)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Secure Toggle Password Prompt Dialog */}
              <Dialog open={!!pendingToggleType} onOpenChange={(open) => !open && (setPendingToggleType(null), setTogglePassword(""), setShowTogglePassword(false))}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif">Confirm Activation</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleToggleSemesters} className="space-y-4 pt-2">
                    <p className="text-sm text-muted-foreground">
                      Confirming will activate all <strong>{pendingToggleType}</strong> semesters and deactivate others.
                      Please enter your admin password to proceed.
                    </p>
                    <div className="space-y-2">
                      <Label>Admin Password</Label>
                      <div className="relative">
                        <Input
                          type={showTogglePassword ? "text" : "password"}
                          required
                          value={togglePassword}
                          onChange={e => setTogglePassword(e.target.value)}
                          className="rounded-xl pr-10"
                          placeholder="Enter password"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setShowTogglePassword(!showTogglePassword)}
                          className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                          aria-label={showTogglePassword ? "Hide password" : "Show password"}
                        >
                          {showTogglePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-4">
                      <Button type="button" variant="outline" onClick={() => setPendingToggleType(null)} className="rounded-xl">Cancel</Button>
                      <Button type="submit" className="rounded-xl" disabled={toggleSemesters.isPending || verifyPassword.isPending}>
                        Confirm Activation
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              {/* DELETE SEMESTER DIALOG */}
              <Dialog open={!!deletingSemester} onOpenChange={(open) => !open && (setDeletingSemester(null), setDeletePassword(""), setShowDeletePassword(false))}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif text-destructive">Delete Semester</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleDeleteSemester} className="space-y-4">
                    <div className="py-2">
                      <p>Are you sure you want to delete the semester <strong>{deletingSemester?.name}</strong>?</p>
                      <p className="text-sm text-muted-foreground mt-2">This will also delete all courses and preferences associated with this semester.</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Admin Password</Label>
                      <div className="relative">
                        <Input
                          type={showDeletePassword ? "text" : "password"}
                          required
                          value={deletePassword}
                          onChange={e => setDeletePassword(e.target.value)}
                          placeholder="Enter password"
                          className="rounded-xl pr-10"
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
                    <div className="flex justify-end gap-3 mt-4 w-full">
                      <Button type="button" variant="outline" onClick={() => setDeletingSemester(null)} className="rounded-xl flex-1">Cancel</Button>
                      <Button type="submit" variant="destructive" disabled={deleteSemester.isPending} className="rounded-xl flex-1">Delete</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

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
                      <Input required value={editSemesterName} onChange={e => setEditSemesterName(e.target.value)} placeholder="Fall 2024" className="rounded-xl" />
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
            </TabsContent>

            {/* PROGRAMS TAB */}
            <TabsContent value="programs" className="m-0 focus-visible:ring-0">
              <div className="p-6 border-b bg-white flex flex-col gap-4">
                <div className="flex justify-between items-center">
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
                          <Input required value={programName} onChange={e => setProgramName(e.target.value)} placeholder="B.Tech Computer Science" className="rounded-xl" />
                        </div>
                        <Button type="submit" className="w-full rounded-xl mt-4" disabled={createProgram.isPending}>Create Program</Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
              <Table>
                <TableHeader className="bg-secondary/40">
                  <TableRow>
                    <TableHead className="font-semibold text-foreground pl-6">Program Name</TableHead>
                    <TableHead className="font-semibold text-foreground text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {programs.length === 0 ? (
                    <TableRow><TableCell colSpan={2} className="text-center py-8 text-muted-foreground">No programs defined.</TableCell></TableRow>
                  ) : programs.map(p => (
                    <TableRow key={p.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="pl-6 font-medium">{p.name}</TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => openEditProgramDialog(p)} title="Edit Program">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeletingProgram(p)}
                            title="Delete Program"
                          >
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
                      <Input required value={editProgramName} onChange={e => setEditProgramName(e.target.value)} className="rounded-xl" />
                    </div>
                    <Button type="submit" className="w-full rounded-xl mt-4" disabled={updateProgram.isPending}>Update Program</Button>
                  </form>
                </DialogContent>
              </Dialog>

              {/* DELETE PROGRAM DIALOG */}
              <Dialog open={!!deletingProgram} onOpenChange={(open) => !open && (setDeletingProgram(null), setDeletePassword(""), setShowDeletePassword(false))}>
                <DialogContent className="sm:max-w-[400px] rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="font-serif text-destructive">Delete Program</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleDeleteProgram} className="space-y-4">
                    <div className="py-2">
                      <p>Are you sure you want to delete the program <strong>{deletingProgram?.name}</strong>?</p>
                      <p className="text-sm text-muted-foreground mt-2">This will also delete all semesters and courses associated with this program.</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Admin Password</Label>
                      <div className="relative">
                        <Input
                          type={showDeletePassword ? "text" : "password"}
                          required
                          value={deletePassword}
                          onChange={e => setDeletePassword(e.target.value)}
                          placeholder="Enter password"
                          className="rounded-xl pr-10"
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
                    <div className="flex justify-end gap-3 mt-4 w-full">
                      <Button type="button" variant="outline" onClick={() => setDeletingProgram(null)} className="rounded-xl flex-1">Cancel</Button>
                      <Button type="submit" variant="destructive" disabled={deleteProgram.isPending} className="rounded-xl flex-1">Delete</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  );
}
