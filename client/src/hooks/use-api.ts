import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type {
  User, Program, Semester, Course, Preference, Deadline, Elective,
  InsertProgram, InsertSemester, InsertCourse, InsertPreference, InsertDeadline, InsertElective,
  EmailSender, InsertEmailSender, EmailSettings, InsertEmailSettings,
  PreviousAllocation, InsertPreviousAllocation
} from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...options, credentials: "include" });
  if (!res.ok) {
    let message = "An error occurred";
    try {
      const error = await res.json();
      message = error.message || message;
    } catch {
      // ignore parse error
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as unknown as T;
  }
  return res.json();
}

// Queries
export function usePrograms() {
  return useQuery({
    queryKey: [api.programs.list.path],
    queryFn: () => fetchApi<Program[]>(api.programs.list.path),
  });
}

export function useSemesters() {
  return useQuery({
    queryKey: [api.semesters.list.path],
    queryFn: () => fetchApi<Semester[]>(api.semesters.list.path),
  });
}

export function useCourses() {
  return useQuery({
    queryKey: [api.courses.list.path],
    queryFn: () => fetchApi<Course[]>(api.courses.list.path),
  });
}

export function usePreferences() {
  return useQuery({
    queryKey: [api.preferences.list.path],
    queryFn: () => fetchApi<Preference[]>(api.preferences.list.path),
  });
}

export function useDeadlines() {
  return useQuery({
    queryKey: [api.deadlines.list.path],
    queryFn: () => fetchApi<Deadline[]>(api.deadlines.list.path),
  });
}

export function useAdminStats(deadlineId?: string) {
  const url = deadlineId
    ? `${api.dashboard.adminStats.path}?deadlineId=${deadlineId}`
    : api.dashboard.adminStats.path;

  return useQuery({
    queryKey: [api.dashboard.adminStats.path, deadlineId],
    queryFn: () => fetchApi<any>(url),
  });
}

export function useUsers() {
  return useQuery({
    queryKey: [api.users.list.path],
    queryFn: () => fetchApi<User[]>(api.users.list.path),
  });
}

export function useElectives() {
  return useQuery({
    queryKey: [api.electives.list.path],
    queryFn: () => fetchApi<Elective[]>(api.electives.list.path),
  });
}

// Mutations
export function useCreateProgram() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: InsertProgram) =>
      fetchApi<Program>(api.programs.create.path, {
        method: api.programs.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.programs.list.path] });
      toast({ title: "Program created successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useCreateSemester() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: InsertSemester) =>
      fetchApi<Semester>(api.semesters.create.path, {
        method: api.semesters.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.semesters.list.path] });
      toast({ title: "Semester created successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: InsertCourse) =>
      fetchApi<Course>(api.courses.create.path, {
        method: api.courses.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.courses.list.path] });
      toast({ title: "Course created successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useSubmitPreferences() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: InsertPreference) =>
      fetchApi<Preference>(api.preferences.create.path, {
        method: api.preferences.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.preferences.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.adminStats.path] });
      toast({ title: "Preferences submitted successfully!" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useCreateDeadline() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: InsertDeadline) =>
      fetchApi<Deadline>(api.deadlines.create.path, {
        method: api.deadlines.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.deadlines.list.path] });
      toast({ title: "Deadline created successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useDeleteDeadline() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, adminPassword }: { id: number; adminPassword: string }) =>
      fetchApi<void>(buildUrl(api.deadlines.delete.path, { id }), {
        method: api.deadlines.delete.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.deadlines.list.path] });
      toast({ title: "Deadline deleted successfully" });
    },
    onError: (err) => toast({ title: "Failed to delete deadline", description: err.message, variant: "destructive" }),
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertCourse> }) =>
      fetchApi<Course>(buildUrl(api.courses.update.path, { id }), {
        method: api.courses.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.courses.list.path] });
      toast({ title: "Course updated successfully" });
    },
    onError: (err) => toast({ title: "Failed to update course", description: err.message, variant: "destructive" }),
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, adminPassword }: { id: number; adminPassword: string }) =>
      fetchApi<void>(buildUrl(api.courses.delete.path, { id }), {
        method: api.courses.delete.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.courses.list.path] });
      toast({ title: "Course deleted successfully" });
    },
    onError: (err) => toast({ title: "Failed to delete course", description: err.message, variant: "destructive" }),
  });
}

export function useUpdateSemester() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertSemester> }) =>
      fetchApi<Semester>(buildUrl(api.semesters.update.path, { id }), {
        method: api.semesters.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.semesters.list.path] });
      toast({ title: "Semester updated successfully" });
    },
    onError: (err) => toast({ title: "Failed to update semester", description: err.message, variant: "destructive" }),
  });
}

export function useDeleteSemester() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, adminPassword }: { id: number; adminPassword: string }) =>
      fetchApi<void>(buildUrl(api.semesters.delete.path, { id }), {
        method: api.semesters.delete.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.semesters.list.path] });
      toast({ title: "Semester deleted successfully" });
    },
    onError: (err) => toast({ title: "Failed to delete semester", description: err.message, variant: "destructive" }),
  });
}

export function useUpdateProgram() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertProgram> }) =>
      fetchApi<Program>(buildUrl(api.programs.update.path, { id }), {
        method: api.programs.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.programs.list.path] });
      toast({ title: "Program updated successfully" });
    },
    onError: (err) => toast({ title: "Failed to update program", description: err.message, variant: "destructive" }),
  });
}

export function useDeleteProgram() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, adminPassword }: { id: number; adminPassword: string }) =>
      fetchApi<void>(buildUrl(api.programs.delete.path, { id }), {
        method: api.programs.delete.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.programs.list.path] });
      toast({ title: "Program deleted successfully" });
    },
    onError: (err) => toast({ title: "Failed to delete program", description: err.message, variant: "destructive" }),
  });
}

export function useToggleSemesters() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (type: "odd" | "even") =>
      fetchApi<void>(buildUrl(api.semesters.toggleType.path, { type }), {
        method: api.semesters.toggleType.method,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.semesters.list.path] });
      toast({ title: "Semesters updated successfully" });
    },
    onError: (err) => toast({ title: "Failed to toggle semesters", description: err.message, variant: "destructive" }),
  });
}

export function useVerifyPassword() {
  return useMutation({
    mutationFn: (data: { password: string }) =>
      fetchApi<{ valid: boolean }>(api.auth.verifyPassword.path, {
        method: api.auth.verifyPassword.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
  });
}

export function useResetPassword() {
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: any) =>
      fetchApi<{ message: string }>(api.auth.resetPassword.path, {
        method: api.auth.resetPassword.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: (data) => {
      toast({ title: "Success", description: data.message });
    },
    onError: (err) => {
      toast({ title: "Failed to reset password", description: err.message, variant: "destructive" });
    }
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: any) =>
      fetchApi<User>(api.users.create.path, {
        method: api.users.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.adminStats.path] });
      toast({ title: "User created successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      fetchApi<User>(buildUrl(api.users.update.path, { id }), {
        method: api.users.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.list.path] });
      toast({ title: "User updated successfully" });
    },
    onError: (err) => toast({ title: "Failed to update user", description: err.message, variant: "destructive" }),
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, adminPassword }: { id: number; adminPassword: string }) =>
      fetchApi<void>(buildUrl(api.users.delete.path, { id }), {
        method: api.users.delete.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.users.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.adminStats.path] });
      toast({ title: "User deleted successfully" });
    },
    onError: (err) => toast({ title: "Failed to delete user", description: err.message, variant: "destructive" }),
  });
}

export function useCreateElective() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: InsertElective) =>
      fetchApi<Elective>(api.electives.create.path, {
        method: api.electives.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.electives.list.path] });
      toast({ title: "Elective created successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useUpdateElective() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertElective> }) =>
      fetchApi<Elective>(buildUrl(api.electives.update.path, { id }), {
        method: api.electives.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.electives.list.path] });
      toast({ title: "Elective updated successfully" });
    },
    onError: (err) => toast({ title: "Failed to update elective", description: err.message, variant: "destructive" }),
  });
}

export function useDeleteElective() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: number) =>
      fetchApi<void>(buildUrl(api.electives.delete.path, { id }), {
        method: api.electives.delete.method,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.electives.list.path] });
      toast({ title: "Elective deleted successfully" });
    },
    onError: (err) => toast({ title: "Failed to delete elective", description: err.message, variant: "destructive" }),
  });
}

export function useToggleElective() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: number) =>
      fetchApi<Elective>(buildUrl(api.electives.toggleActive.path, { id }), {
        method: api.electives.toggleActive.method,
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.electives.list.path] });
      toast({ title: data.isActive ? "Elective Activated" : "Elective Deactivated" });
    },
    onError: (err) => toast({ title: "Failed to toggle status", description: err.message, variant: "destructive" }),
  });
}

// Email Notifications
export function useEmailSenders() {
  return useQuery({
    queryKey: ["/api/email-senders"],
    queryFn: () => fetchApi<EmailSender[]>("/api/email-senders"),
  });
}

export function useCreateEmailSender() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: InsertEmailSender) =>
      fetchApi<EmailSender>("/api/email-senders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-senders"] });
      toast({ title: "Sender added successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useUpdateEmailSender() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertEmailSender> }) =>
      fetchApi<EmailSender>(`/api/email-senders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-senders"] });
      toast({ title: "Sender updated successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useDeleteEmailSender() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: number) =>
      fetchApi<void>(`/api/email-senders/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-senders"] });
      toast({ title: "Sender deleted successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useEmailSettings() {
  return useQuery({
    queryKey: ["/api/email-settings"],
    queryFn: () => fetchApi<EmailSettings[]>("/api/email-settings"),
  });
}

export function useUpdateEmailSetting() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: { key: string; value: string }) =>
      fetchApi<EmailSettings>("/api/email-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-settings"] });
      toast({ title: "Settings updated successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useRecipients() {
  return useQuery({
    queryKey: ["/api/recipients"],
    queryFn: () => fetchApi<User[]>("/api/recipients"),
  });
}

export function useSendEmail() {
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: { senderId: number; recipientIds: number[]; subject: string; body: string }) =>
      fetchApi<{ success: boolean; message: string }>("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: (data) => {
      toast({ title: "Success", description: data.message });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

// Previous Allocations
export function usePreviousAllocations(params: { facultyId?: number; courseId?: number; electiveId?: number } = {}) {
  const queryParams = new URLSearchParams();
  if (params.facultyId) queryParams.append("facultyId", params.facultyId.toString());
  if (params.courseId) queryParams.append("courseId", params.courseId.toString());
  if (params.electiveId) queryParams.append("electiveId", params.electiveId.toString());

  const url = `/api/previous-allocations${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;

  return useQuery({
    queryKey: ["/api/previous-allocations", params],
    queryFn: () => fetchApi<PreviousAllocation[]>(url),
  });
}

export function useCreatePreviousAllocation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (data: InsertPreviousAllocation) =>
      fetchApi<PreviousAllocation>("/api/previous-allocations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/previous-allocations"] });
      toast({ title: "Allocation added successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useUpdatePreviousAllocation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertPreviousAllocation> }) =>
      fetchApi<PreviousAllocation>(`/api/previous-allocations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/previous-allocations"] });
      toast({ title: "Allocation updated successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}

export function useDeletePreviousAllocation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: (id: number) =>
      fetchApi<void>(`/api/previous-allocations/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/previous-allocations"] });
      toast({ title: "Allocation deleted successfully" });
    },
    onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });
}
