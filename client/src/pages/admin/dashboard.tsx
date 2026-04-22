import { useState, useEffect } from "react";
import { useAdminStats, useDeadlines } from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileCheck, Clock, TrendingUp, PieChart as PieChartIcon, RefreshCw } from "lucide-react";
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";

export default function AdminDashboard() {
  const { data: deadlines = [] } = useDeadlines();
  const [selectedDeadlineId, setSelectedDeadlineId] = useState<string>("");

  useEffect(() => {
    if (deadlines.length > 0 && !selectedDeadlineId) {
      setSelectedDeadlineId(String(deadlines[0].id));
    }
  }, [deadlines, selectedDeadlineId]);

  const { data: stats, isLoading, refetch } = useAdminStats(selectedDeadlineId);



  const COLORS = [
    "hsl(var(--chart-2))",
    "hsl(var(--chart-1))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-1))",
    "hsl(var(--chart-3))",
  ];

  const topCourseDemand = (stats?.courseDemand || []).slice(0, 5);

  // Force integer-only Y-axis ticks
  const trendSubmissions = (stats?.submissionTrends || []).map((t: any) => Number(t.submissions));
  const maxTrendValue = Math.max(0, ...trendSubmissions);
  const tickMax = Math.min(maxTrendValue, 10);
  const trendTicks = Array.from({ length: tickMax + 1 }, (_, i) => i);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Stats Cards Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm shadow-black/5 rounded-2xl bg-card">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Total Faculty
              </p>
              <h3 className="text-3xl font-bold mt-1 text-foreground">{stats?.totalFaculty ?? 0}</h3>
            </div>
          </CardContent>
        </Card>

        {/* Submissions Card */}
        <Card className="border-none shadow-sm shadow-black/5 rounded-2xl bg-card">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-2">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Submissions
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={selectedDeadlineId}
                onValueChange={setSelectedDeadlineId}
              >
                <SelectTrigger className="w-full h-9 rounded-xl border-border/50 bg-background shadow-sm">
                  <SelectValue placeholder="Select cycle" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-border/50 shadow-xl">
                  {deadlines.map((deadline) => (
                    <SelectItem key={deadline.id} value={String(deadline.id)} className="rounded-lg">
                      <div className="flex flex-col items-start gap-0.5">
                        <span className="font-medium text-sm">{deadline.name}</span>
                        <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                          {format(new Date(deadline.deadlineTimestamp), "PPP")}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <button
                onClick={() => void refetch()}
                className="p-2 rounded-xl hover:bg-muted transition-colors border border-border/50 bg-background shadow-sm"
                title="Refresh statistics"
              >
                <RefreshCw className="h-5 w-5" />
              </button>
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
              <h3 className="text-3xl font-bold mt-1 text-foreground">{stats?.pendingSubmissions ?? 0}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {isLoading || !stats ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-[400px] w-full rounded-2xl" />
            <Skeleton className="h-[400px] w-full rounded-2xl" />
          </div>
        </div>
      ) : (
        <>
          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Submission Trends */}
            <Card className="border border-border/50 shadow-lg rounded-2xl relative">
              <CardHeader className="pb-2 border-b border-border/50 px-6 py-5 flex flex-row items-center gap-3 space-y-0">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-muted-foreground" />
                  <CardTitle className="text-lg font-serif">Submissions Trend</CardTitle>
                </div>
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
                      <Tooltip 
                        labelFormatter={(label) => `Submitted At: ${label}`}
                        formatter={(value) => [`${value} Faculty`, "Submissions"]}
                      />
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
                    <PieChart>
                      <Pie
                        data={topCourseDemand}
                        cx="50%"
                        cy="50%"
                        innerRadius={80}
                        outerRadius={110}
                        paddingAngle={2}
                        dataKey="demand"
                        nameKey="courseName"
                      >
                        {topCourseDemand.map((entry: any, index: number) => (
                          <Cell key={index} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number, name: string) => {
                          const total = (stats?.courseDemand || []).reduce((acc: number, curr: any) => acc + (curr.demand || 0), 0);
                          const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : "0.0";
                          return [`${value} (${percentage}%)`, name];
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}