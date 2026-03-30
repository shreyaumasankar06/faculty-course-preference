import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookOpen, Eye, EyeOff, Loader2 } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoggingIn } = useAuth();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login({ email, password });
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-background">
      {/* Hero Section */}
      <div className="hidden md:flex flex-1 relative bg-primary items-center justify-center p-12 overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-20 mix-blend-overlay">
          {/* landing page hero scenic university library architecture */}
          <img
            src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1920&h=1080&fit=crop"
            alt="University Library"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 to-accent/90 z-10" />

        <div className="relative z-20 max-w-lg text-primary-foreground">
          <div className="flex items-center gap-4 mb-10">
            <div className="h-20 w-20 bg-white rounded-2xl flex items-center justify-center shadow-2xl p-2">
              <img
                src="/PSGCT-Coimbatore-Logo.png"
                alt="PSG Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <h2 className="font-serif font-bold text-2xl leading-tight text-white">
                PSG College of
              </h2>
              <h2 className="font-serif font-bold text-2xl leading-tight text-white">
                Technology
              </h2>
            </div>
          </div>
          <h1 className="font-serif text-5xl font-bold mb-6 leading-tight">Faculty Course Preference System</h1>
          <p className="text-lg text-primary-foreground/80 font-medium leading-relaxed">
            Streamlining the academic course allocation process. Faculty members can seamlessly submit their preferences for the upcoming semesters while administration handles scheduling with data-driven insights.
          </p>
        </div>
      </div>

      {/* Login Form Section */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 relative">
        <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] dark:bg-grid-slate-700/25 z-0" />

        <Card className="w-full max-w-md relative z-10 border-none shadow-2xl bg-card/80 backdrop-blur-xl rounded-3xl overflow-hidden">
          <div className="h-2 w-full bg-gradient-to-r from-primary to-accent" />
          <CardHeader className="px-8 pt-10 pb-6">
            <CardTitle className="font-serif text-3xl font-bold text-foreground">Welcome Back</CardTitle>
            <CardDescription className="text-base mt-2">
              Sign in to your university account to continue
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-10">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold text-foreground/80">Institutional Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 px-4 rounded-xl border-border bg-background focus-visible:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-sm font-semibold text-foreground/80">Password</Label>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 px-4 rounded-xl border-border bg-background focus-visible:ring-primary/20 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-muted-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 mt-4 transition-all duration-200 hover:-translate-y-0.5"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? (
                  <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Authenticating...</>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
