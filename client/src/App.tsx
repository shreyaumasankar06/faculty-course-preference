import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider, useAuth } from "@/hooks/use-auth";

// Pages
import Login from "@/pages/auth/login";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminScheme from "@/pages/admin/scheme";
import AdminDeadlines from "@/pages/admin/deadlines";
import AdminUsers from "@/pages/admin/users";
import AdminNotifications from "@/pages/admin/notifications";
import AdminPreviousAllocations from "@/pages/admin/previous-allocations";
import FacultyDashboard from "@/pages/faculty/dashboard";
import FacultyCourses from "@/pages/faculty/courses";
import FacultyPreferences from "@/pages/faculty/preferences";

// Layout
import { AppLayout } from "@/components/layout/app-layout";
import { Loader2 } from "lucide-react";

function ProtectedRoute({ component: Component, allowedRole }: { component: any, allowedRole?: "ADMIN" | "FACULTY" }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="h-screen w-full flex items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (allowedRole && user.role !== allowedRole) {
    // Redirect to their respective dashboard if they try to access wrong role path
    return <Redirect to={user.role === "ADMIN" ? "/admin" : "/faculty"} />;
  }

  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="h-screen w-full flex items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <Switch>
      <Route path="/">
        {user ? (
          <Redirect to={user.role === "ADMIN" ? "/admin" : "/faculty"} />
        ) : (
          <Redirect to="/login" />
        )}
      </Route>

      <Route path="/login">
        {user ? <Redirect to={user.role === "ADMIN" ? "/admin" : "/faculty"} /> : <Login />}
      </Route>

      {/* Admin Routes */}
      <Route path="/admin">
        <ProtectedRoute component={AdminDashboard} allowedRole="ADMIN" />
      </Route>
      <Route path="/admin/scheme">
        <ProtectedRoute component={AdminScheme} allowedRole="ADMIN" />
      </Route>
      <Route path="/admin/deadlines">
        <ProtectedRoute component={AdminDeadlines} allowedRole="ADMIN" />
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute component={AdminUsers} allowedRole="ADMIN" />
      </Route>
      <Route path="/admin/notifications">
        <ProtectedRoute component={AdminNotifications} allowedRole="ADMIN" />
      </Route>
      <Route path="/admin/previous-allocations">
        <ProtectedRoute component={AdminPreviousAllocations} allowedRole="ADMIN" />
      </Route>

      {/* Faculty Routes */}
      <Route path="/faculty">
        <ProtectedRoute component={FacultyDashboard} allowedRole="FACULTY" />
      </Route>
      <Route path="/faculty/courses">
        <ProtectedRoute component={FacultyCourses} allowedRole="FACULTY" />
      </Route>
      <Route path="/faculty/preferences">
        <ProtectedRoute component={FacultyPreferences} allowedRole="FACULTY" />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Router />
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
