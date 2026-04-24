import { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  BookOpen,
  CalendarClock,
  CheckSquare,
  LogOut,
  User as UserIcon,
  Library,
  Lock,
  Eye,
  EyeOff,
  Users,
  Mail,
  History
} from "lucide-react";
import { useResetPassword } from "@/hooks/use-api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  if (!user) return <>{children}</>;

  const adminLinks = [
    { title: "Dashboard", url: "/admin", icon: LayoutDashboard },
    { title: "Scheme Management", url: "/admin/scheme", icon: Library },
    { title: "User Management", url: "/admin/users", icon: Users },
    { title: "Previous Allocations", url: "/admin/previous-allocations", icon: History },
    { title: "Deadlines", url: "/admin/deadlines", icon: CalendarClock },
    { title: "Notifications", url: "/admin/notifications", icon: Mail },
  ];

  const facultyLinks = [
    { title: "Overview", url: "/faculty", icon: LayoutDashboard },
    { title: "Browse Courses", url: "/faculty/courses", icon: BookOpen },
    { title: "Submit Preferences", url: "/faculty/preferences", icon: CheckSquare },
  ];

  const links = user.role === "ADMIN" ? adminLinks : facultyLinks;

  const style = {
    "--sidebar-width": "18rem",
    "--sidebar-width-icon": "4rem",
  } as React.CSSProperties;

  return (
    <SidebarProvider style={style}>
      <div className="flex h-screen w-full bg-background overflow-hidden">
        <Sidebar className="border-r border-sidebar-border shadow-sm">
          <SidebarHeader className="p-6">
            <Link href="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
              <img
                src="/PSGCT-Coimbatore-Logo.png"
                alt="PSG Logo"
                className="h-12 w-auto object-contain"
              />
              <div className="flex flex-col">
                <h2 className="font-serif font-bold text-[15px] leading-tight text-[#003366]">
                  PSG College of
                </h2>
                <h2 className="font-serif font-bold text-[15px] leading-tight text-[#003366]">
                  Technology
                </h2>
              </div>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-3">
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="gap-2">
                  {links.map((link) => (
                    <SidebarMenuItem key={link.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={location === link.url}
                        className="rounded-md font-medium text-[15px] h-11"
                      >
                        <Link href={link.url} className="flex items-center gap-3">
                          <link.icon className="h-5 w-5" />
                          <span>{link.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-4 border-t border-sidebar-border/50">
            <div className="flex items-center gap-3 px-2 py-3 bg-sidebar-accent/50 rounded-lg mb-3">
              <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                <UserIcon className="h-4 w-4 text-primary-foreground" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-semibold truncate text-sidebar-foreground">{user.name}</p>
                <p className="text-xs text-sidebar-foreground/70 truncate">{user.role}</p>
              </div>
            </div>
            <ResetPasswordDialog />
            <Button
              variant="outline"
              className="w-full justify-start gap-2 bg-transparent border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground mt-2"
              onClick={() => logout()}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </SidebarFooter>
        </Sidebar>

        <div className="flex-1 flex flex-col min-w-0 bg-secondary/30">
          <header className="h-16 flex items-center justify-between px-8 bg-card border-b shadow-sm sticky top-0 z-10">
            <h1 className="font-serif text-xl font-semibold text-foreground">
              {links.find(l => l.url === location)?.title || "Dashboard"}
            </h1>
            <div className="text-sm text-muted-foreground font-medium">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-6xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function ResetPasswordDialog() {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const resetPassword = useResetPassword();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert("New passwords do not match");
      return;
    }
    resetPassword.mutate({ currentPassword, newPassword }, {
      onSuccess: () => {
        setOpen(false);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start gap-2 bg-transparent border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <Lock className="h-4 w-4" />
          Reset Password
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif">Reset Password</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label>Current Password</Label>
            <div className="relative">
              <Input
                type={showCurrent ? "text" : "password"}
                required
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                className="rounded-xl pr-10"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showCurrent ? "Hide password" : "Show password"}
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>New Password</Label>
            <div className="relative">
              <Input
                type={showNew ? "text" : "password"}
                required
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="rounded-xl pr-10"
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showNew ? "Hide password" : "Show password"}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Confirm New Password</Label>
            <div className="relative">
              <Input
                type={showConfirm ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="rounded-xl pr-10"
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showConfirm ? "Hide password" : "Show password"}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <Button type="submit" className="w-full rounded-xl mt-4" disabled={resetPassword.isPending}>
            {resetPassword.isPending ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
