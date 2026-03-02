import { useState } from "react";
import { useCourses, usePrograms, useSemesters } from "@/hooks/use-api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, BookMarked } from "lucide-react";

export default function FacultyCourses() {
  const { data: courses = [] } = useCourses();
  const { data: programs = [] } = usePrograms();
  const { data: semesters = [] } = useSemesters();

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [filterProg, setFilterProg] = useState("ALL");

  const filteredCourses = courses.filter(c => {
    const matchSearch = c.courseCode.toLowerCase().includes(search.toLowerCase()) || 
                        c.courseName.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === "ALL" || c.type === filterType;
    const matchProg = filterProg === "ALL" || c.programId.toString() === filterProg;
    return matchSearch && matchType && matchProg;
  });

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
                <SelectItem value="THEORY">Theory</SelectItem>
                <SelectItem value="LAB">Laboratory</SelectItem>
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
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredCourses.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            No courses found matching your criteria.
          </div>
        ) : (
          filteredCourses.map(c => {
            const sem = semesters.find(s => s.id === c.semesterId);
            const prog = programs.find(p => p.id === c.programId);
            return (
              <Card key={c.id} className="border border-border/50 shadow-sm hover:shadow-lg transition-shadow rounded-2xl overflow-hidden group">
                <div className={`h-2 w-full ${c.type === 'THEORY' ? 'bg-primary' : 'bg-accent'}`} />
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <Badge variant="outline" className="font-mono bg-secondary/50 rounded-md">
                      {c.courseCode}
                    </Badge>
                    <Badge variant={c.type === 'THEORY' ? 'default' : 'secondary'} className="rounded-md shadow-sm">
                      {c.type}
                    </Badge>
                  </div>
                  <h3 className="font-serif font-bold text-lg leading-tight mb-2 group-hover:text-primary transition-colors">
                    {c.courseName}
                  </h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-4">
                    <BookMarked className="h-4 w-4" />
                    <span>{prog?.name} • {sem?.name}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
