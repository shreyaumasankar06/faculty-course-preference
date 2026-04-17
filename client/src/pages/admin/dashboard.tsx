import { useMemo } from "react";
import { useAdminStats, useCourses, usePreferences } from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileCheck, Clock, TrendingUp, PieChart as PieChartIcon, RefreshCw } from "lucide-react";
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboard() {
  const { data: stats, isLoading, refetch } = useAdminStats();
  const { data: preferences = [], isLoading: isLoadingPrefs, refetch: refetchPreferences } = usePreferences();
  const { data: courses = [], isLoading: isLoadingCourses, refetch: refetchCourses } = useCourses();

  // Use a blue-only palette for the "Top Course Demand" pie chart.
  const COLORS = [
    "hsl(var(--chart-2))",
    "hsl(var(--chart-1))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-1))",
    "hsl(var(--chart-3))",
  ];

  const courseDemand = useMemo(() => {
    // demand = number of distinct faculty who selected the course across all preferences.
    const courseIdToCode = new Map<number, string>(
      (courses as any[]).map((c) => [c.id, String(c.courseCode)] as const)
    );

    const facultyByCourseId = new Map<number, Set<number>>();

    for (const pref of preferences as any[]) {
      const facultyId: number = pref.facultyId;
      const slotIds: (number | null)[] = [
        pref.theoryPref1, pref.theoryPref2, pref.theoryPref3, pref.theoryPref4,
        pref.labPref1, pref.labPref2, pref.labPref3
      ];

      for (const courseId of slotIds) {
        if (!courseId || !courseIdToCode.has(courseId)) continue;
        if (!facultyByCourseId.has(courseId)) facultyByCourseId.set(courseId, new Set());
        facultyByCourseId.get(courseId)!.add(facultyId);
      }
    }

    return Array.from(facultyByCourseId.entries())
      .map(([courseId, facultySet]) => ({
        courseCode: courseIdToCode.get(courseId) || String(courseId),
        demand: facultySet.size,
      }))
      .sort((a, b) => b.demand - a.demand);
  }, [courses, preferences]);

  if (isLoading || isLoadingPrefs || isLoadingCourses || !stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[400px] w-full rounded-2xl" />
          <Skeleton className="h-[400px] w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  const topCourseDemand = courseDemand.slice(0, 5);

  // Force integer-only Y-axis ticks (Recharts may otherwise auto-pick fractional ticks
  // when the data range is small, e.g. only values like 1).
  const trendSubmissions = (stats.submissionTrends || []).map((t: any) => Number(t.submissions));
  const maxTrendValue = Math.max(0, ...trendSubmissions);
  const tickMax = Math.min(maxTrendValue, 10); // cap ticks for readability
  const trendTicks = Array.from({ length: tickMax + 1 }, (_, i) => i);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm shadow-black/5 rounded-2xl bg-card">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Total Faculty
              </p>
              <h3 className="text-3xl font-bold mt-1 text-foreground">{stats.totalFaculty}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm shadow-black/5 rounded-2xl bg-card">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
              <FileCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Submissions
              </p>
              <h3 className="text-3xl font-bold mt-1 text-foreground">{stats.totalSubmissions}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm shadow-black/5 rounded-2xl bg-card">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Pending
              </p>
              <h3 className="text-3xl font-bold mt-1 text-foreground">{stats.pendingSubmissions}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm shadow-black/5 rounded-2xl bg-primary text-primary-foreground">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="absolute right-0 top-0 opacity-10 translate-x-1/4 -translate-y-1/4">
              <PieChartIcon className="h-24 w-24" />
            </div>
            <p className="text-sm font-semibold uppercase tracking-wider relative z-10">
              Completion
            </p>
            <h3 className="text-3xl font-bold mt-1 relative z-10">
              {Math.round((stats.totalSubmissions / stats.totalFaculty) * 100) || 0}%
            </h3>
            <div className="w-full bg-primary-foreground/20 rounded-full h-2 mt-3">
              <div
                className="bg-white h-2 rounded-full"
                style={{
                  width: `${Math.round(
                    (stats.totalSubmissions / stats.totalFaculty) * 100
                  ) || 0}%`
                }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Submission Trends */}
        <Card className="border border-border/50 shadow-lg rounded-2xl relative">
          <CardHeader className="pb-2 border-b border-border/50 px-6 py-5 flex flex-row items-center gap-3 space-y-0">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-lg font-serif">Submissions Trend</CardTitle>
            </div>

            {/* Refresh Button */}
            <button
              onClick={() => void refetch()}
              className="p-2 rounded-full hover:bg-muted transition"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </CardHeader>

          <CardContent className="p-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.submissionTrends}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" />
                  <YAxis
                    dataKey="submissions"
                    ticks={trendTicks}
                    allowDecimals={false}
                    label={{ value: "No. of Faculty", angle: -90, position: "insideLeft" }}
                  />
                  <Tooltip />
                  <Line type="monotone" dataKey="submissions" stroke="hsl(var(--primary))" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top Course Demand */}
        <Card className="border border-border/50 shadow-lg rounded-2xl relative">
          <CardHeader className="pb-2 border-b border-border/50 px-6 py-5 flex flex-row items-center gap-3 space-y-0">
            <div className="flex items-center gap-2">
              <PieChartIcon className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-lg font-serif">Top Course Demand</CardTitle>
            </div>

            {/* Refresh Button */}
            <button
              onClick={() => void Promise.all([refetchPreferences(), refetchCourses()])}
              className="p-2 rounded-full hover:bg-muted transition"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          </CardHeader>

          <CardContent className="p-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={topCourseDemand}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={2}
                    dataKey="demand"
                    nameKey="courseCode"
                  >
                    {topCourseDemand.map((entry: any, index: number) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}