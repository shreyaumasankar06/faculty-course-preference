import { useState } from "react";
import {
    useUsers,
    usePreviousAllocations,
    useCreatePreviousAllocation,
    useUpdatePreviousAllocation,
    useDeletePreviousAllocation,
    useCourses,
    useElectives,
    useSemesters,
    usePrograms
} from "@/hooks/use-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Edit2, Trash2, History, UserCircle, Save, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { type User, type PreviousAllocation, type Course, type Elective } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function AdminPreviousAllocations() {
    const { toast } = useToast();
    const { data: users = [] } = useUsers();
    const { data: courses = [] } = useCourses();
    const { data: electives = [] } = useElectives();
    const { data: semesters = [] } = useSemesters();
    const { data: programs = [] } = usePrograms();

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedFaculty, setSelectedFaculty] = useState<User | null>(null);

    const { data: allocations = [], isLoading: isLoadingAllocations } = usePreviousAllocations(
        selectedFaculty ? { facultyId: selectedFaculty.id } : {}
    );

    const createAllocation = useCreatePreviousAllocation();
    const updateAllocation = useUpdatePreviousAllocation();
    const deleteAllocation = useDeletePreviousAllocation();

    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingAllocation, setEditingAllocation] = useState<PreviousAllocation | null>(null);

    const [formData, setFormData] = useState({
        semesterId: "",
        courseId: "",
        electiveId: "",
        academicYear: "",
        type: "Theory"
    });

    const facultyUsers = users.filter(u => u.role === "FACULTY");
    const filteredFaculty = facultyUsers.filter(u =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedFaculty) return;

        if (!formData.academicYear || !formData.semesterId || (formData.type === "Theory" ? !formData.courseId : !formData.electiveId)) {
            toast({
                title: "Validation Error",
                description: "Fields cannot be empty",
                variant: "destructive"
            });
            return;
        }

        if (formData.type === "Theory") {
            const selectedCourse = courses.find(c => c.id.toString() === formData.courseId);
            if (selectedCourse && selectedCourse.semesterId.toString() !== formData.semesterId) {
                toast({
                    title: "Validation Error",
                    description: "The selected course does not belong to the selected semester.",
                    variant: "destructive"
                });
                return;
            }
        }

        createAllocation.mutate({
            facultyId: selectedFaculty.id,
            semesterId: parseInt(formData.semesterId),
            courseId: formData.type === "Elective" ? null : parseInt(formData.courseId),
            electiveId: formData.type === "Elective" ? parseInt(formData.electiveId) : null,
            academicYear: formData.academicYear
        }, {
            onSuccess: () => {
                setIsAddOpen(false);
                resetForm();
            }
        });
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingAllocation) return;

        if (!formData.academicYear || !formData.semesterId || (formData.type === "Theory" ? !formData.courseId : !formData.electiveId)) {
            toast({
                title: "Validation Error",
                description: "Fields cannot be empty",
                variant: "destructive"
            });
            return;
        }

        if (formData.type === "Theory") {
            const selectedCourse = courses.find(c => c.id.toString() === formData.courseId);
            if (selectedCourse && selectedCourse.semesterId.toString() !== formData.semesterId) {
                toast({
                    title: "Validation Error",
                    description: "The selected course does not belong to the selected semester.",
                    variant: "destructive"
                });
                return;
            }
        }

        updateAllocation.mutate({
            id: editingAllocation.id,
            data: {
                semesterId: parseInt(formData.semesterId),
                courseId: formData.type === "Elective" ? null : parseInt(formData.courseId),
                electiveId: formData.type === "Elective" ? parseInt(formData.electiveId) : null,
                academicYear: formData.academicYear
            }
        }, {
            onSuccess: () => {
                setEditingAllocation(null);
                resetForm();
            }
        });
    };

    const resetForm = () => {
        setFormData({
            semesterId: "",
            courseId: "",
            electiveId: "",
            academicYear: "",
            type: "Theory"
        });
    };

    const openEdit = (alloc: PreviousAllocation) => {
        setEditingAllocation(alloc);
        setFormData({
            semesterId: alloc.semesterId.toString(),
            courseId: alloc.courseId?.toString() || "",
            electiveId: alloc.electiveId?.toString() || "",
            academicYear: alloc.academicYear,
            type: alloc.electiveId ? "Elective" : "Theory"
        });
    };

    const getAcademicYears = () => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear; i >= 2015; i--) {
            years.push(`${i}-${(i + 1).toString().slice(-2)}`);
        }
        return years;
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div>
                <h2 className="text-2xl font-serif font-bold text-foreground">Previous Allocations</h2>
                <p className="text-muted-foreground mt-1">Manage historical course and elective allocations for faculty</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Faculty Search List */}
                <Card className="md:col-span-1 border-none shadow-xl shadow-black/5 rounded-2xl bg-card overflow-hidden h-fit">
                    <CardHeader className="bg-secondary/30 border-b border-border/50 pb-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search faculty..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="pl-9 rounded-xl bg-background border-border/50"
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 max-h-[600px] overflow-y-auto">
                        <div className="divide-y divide-border/50">
                            {filteredFaculty.length === 0 ? (
                                <div className="p-8 text-center text-muted-foreground text-sm">No faculty found</div>
                            ) : (
                                filteredFaculty.map(user => (
                                    <button
                                        key={user.id}
                                        onClick={() => setSelectedFaculty(user)}
                                        className={`w-full text-left p-4 hover:bg-primary/5 transition-colors flex items-center gap-3 ${selectedFaculty?.id === user.id ? "bg-primary/10 border-r-4 border-primary" : ""
                                            }`}
                                    >
                                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
                                            <UserCircle className="h-6 w-6" />
                                        </div>
                                        <div className="overflow-hidden">
                                            <div className="font-semibold truncate">{user.name}</div>
                                            <div className="text-xs text-muted-foreground truncate">{user.email}</div>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Allocations Table */}
                <Card className="md:col-span-3 border-none shadow-xl shadow-black/5 rounded-2xl bg-card overflow-hidden">
                    <CardHeader className="bg-secondary/30 border-b border-border/50 pb-6 flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="font-serif">
                                {selectedFaculty ? `${selectedFaculty.name}'s History` : "Select a Faculty"}
                            </CardTitle>
                            <CardDescription>
                                {selectedFaculty ? "View and manage historical course records" : "Choose a faculty member from the left to view history"}
                            </CardDescription>
                        </div>
                        {selectedFaculty && (
                            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                                <DialogTrigger asChild>
                                    <Button className="rounded-xl gap-2 h-10 px-4" onClick={resetForm}>
                                        <Plus className="h-4 w-4" /> Add Record
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-[500px] rounded-2xl">
                                    <DialogHeader>
                                        <DialogTitle className="font-serif">Add Allocation Record</DialogTitle>
                                        <CardDescription>Record a past course allocation for {selectedFaculty.name}</CardDescription>
                                    </DialogHeader>
                                    <form onSubmit={handleCreate} className="space-y-4 pt-4">
                                        <AllocationForm
                                            formData={formData}
                                            setFormData={setFormData}
                                            semesters={semesters}
                                            courses={courses}
                                            electives={electives}
                                            programs={programs}
                                            academicYears={getAcademicYears()}
                                        />
                                        <Button type="submit" className="w-full rounded-xl mt-4" disabled={createAllocation.isPending}>
                                            {createAllocation.isPending ? "Adding..." : "Add Record"}
                                        </Button>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        )}
                    </CardHeader>
                    <CardContent className="p-0">
                        {!selectedFaculty ? (
                            <div className="py-20 text-center text-muted-foreground">
                                <History className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                <p>Select a faculty member from the sidebar to view their allocation history.</p>
                            </div>
                        ) : isLoadingAllocations ? (
                            <div className="py-20 text-center text-muted-foreground">Loading allocations...</div>
                        ) : allocations.length === 0 ? (
                            <div className="py-20 text-center text-muted-foreground">
                                <p>No previous allocations recorded for this faculty.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                                            <TableHead>Academic Year</TableHead>
                                            <TableHead>Semester</TableHead>
                                            <TableHead>Course/Elective</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {allocations.map((alloc) => {
                                            const sem = semesters.find(s => s.id === alloc.semesterId);
                                            const course = courses.find(c => c.id === alloc.courseId);
                                            const elective = electives.find(e => e.id === alloc.electiveId);

                                            return (
                                                <TableRow key={alloc.id} className="group hover:bg-muted/20 transition-colors">
                                                    <TableCell className="font-medium">{alloc.academicYear}</TableCell>
                                                    <TableCell>{sem?.name || `ID: ${alloc.semesterId}`}</TableCell>
                                                    <TableCell>
                                                        <div className="flex flex-col">
                                                            {course ? (
                                                                <>
                                                                    <span className="font-semibold">{course.courseName}</span>
                                                                    <span className="text-xs text-muted-foreground">{course.courseCode}</span>
                                                                </>
                                                            ) : elective ? (
                                                                <>
                                                                    <span className="font-semibold">{elective.courseName}</span>
                                                                    <span className="text-xs text-muted-foreground">{elective.courseCode}</span>
                                                                </>
                                                            ) : (
                                                                <span className="text-destructive">Not Found</span>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="rounded-md">
                                                            {course ? course.type : "Elective"}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(alloc)}>
                                                                <Edit2 className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                                                onClick={() => deleteAllocation.mutate(alloc.id)}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Edit Dialog */}
            <Dialog open={!!editingAllocation} onOpenChange={(open) => !open && setEditingAllocation(null)}>
                <DialogContent className="sm:max-w-[500px] rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="font-serif">Edit Allocation Record</DialogTitle>
                        <CardDescription>Update details for this historical record</CardDescription>
                    </DialogHeader>
                    <form onSubmit={handleUpdate} className="space-y-4 pt-4">
                        <AllocationForm
                            formData={formData}
                            setFormData={setFormData}
                            semesters={semesters}
                            courses={courses}
                            electives={electives}
                            programs={programs}
                            academicYears={getAcademicYears()}
                        />
                        <div className="grid grid-cols-2 gap-3 mt-4">
                            <Button type="button" variant="outline" onClick={() => setEditingAllocation(null)} className="rounded-xl">
                                Cancel
                            </Button>
                            <Button type="submit" className="rounded-xl" disabled={updateAllocation.isPending}>
                                {updateAllocation.isPending ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function AllocationForm({ formData, setFormData, semesters, courses, electives, programs, academicYears }: any) {
    const [selectedProgramId, setSelectedProgramId] = useState<string>("");

    // Automatically set program if semester is already selected (e.g. in Edit mode)
    useState(() => {
        if (formData.semesterId) {
            const sem = semesters.find((s: any) => s.id.toString() === formData.semesterId);
            if (sem) setSelectedProgramId(sem.programId.toString());
        }
    });

    const filteredSemesters = selectedProgramId
        ? semesters.filter((s: any) => s.programId.toString() === selectedProgramId)
        : semesters;

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label>Program</Label>
                <Select
                    value={selectedProgramId}
                    onValueChange={v => {
                        setSelectedProgramId(v);
                        setFormData({ ...formData, semesterId: "" }); // Reset semester if program changes
                    }}
                >
                    <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="Filter by program" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">All Programs</SelectItem>
                        {programs.map((p: any) => (
                            <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Academic Year</Label>
                    <Select
                        value={formData.academicYear}
                        onValueChange={v => setFormData({ ...formData, academicYear: v })}
                    >
                        <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                            {academicYears.map((year: string) => (
                                <SelectItem key={year} value={year}>{year}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Semester</Label>
                    <Select
                        value={formData.semesterId}
                        onValueChange={v => setFormData({ ...formData, semesterId: v })}
                        disabled={!selectedProgramId || selectedProgramId === "none"}
                    >
                        <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder={!selectedProgramId || selectedProgramId === "none" ? "Select program first" : "Select sem"} />
                        </SelectTrigger>
                        <SelectContent>
                            {filteredSemesters.map((sem: any) => (
                                <SelectItem key={sem.id} value={sem.id.toString()}>{sem.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-2">
                <Label>Type</Label>
                <Select
                    value={formData.type}
                    onValueChange={v => setFormData({ ...formData, type: v, courseId: "", electiveId: "" })}
                >
                    <SelectTrigger className="rounded-xl">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Theory">Theory/Lab Course</SelectItem>
                        <SelectItem value="Elective">Elective</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {formData.type === "Theory" ? (
                <div className="space-y-2">
                    <Label>Course</Label>
                    <Select
                        value={formData.courseId}
                        onValueChange={v => setFormData({ ...formData, courseId: v })}
                    >
                        <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="Select course" />
                        </SelectTrigger>
                        <SelectContent>
                            {courses.map((c: any) => (
                                <SelectItem key={c.id} value={c.id.toString()}>
                                    {c.courseCode} - {c.courseName}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            ) : (
                <div className="space-y-2">
                    <Label>Elective</Label>
                    <Select
                        value={formData.electiveId}
                        onValueChange={v => setFormData({ ...formData, electiveId: v })}
                    >
                        <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="Select elective" />
                        </SelectTrigger>
                        <SelectContent>
                            {electives.map((e: any) => (
                                <SelectItem key={e.id} value={e.id.toString()}>
                                    {e.courseCode} - {e.courseName}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
        </div>
    );
}
