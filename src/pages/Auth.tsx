import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { CoachBlob } from "@/components/ai/CoachBlob";
import type { JellyBlobMood } from "feral-blob";
import { pipfolioLogo } from "@/lib/brand";

const Auth = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [field, setField] = useState<"email" | "password" | null>(null);

  const blobMood: JellyBlobMood =
    field === "password" ? "password" : loading ? "hmm" : email.includes("@") ? "happy" : "neutral";
  const blobLine =
    field === "password"
      ? "Eyes closed, I promise."
      : loading
      ? "Checking your credentials…"
      : field === "email"
      ? "Type the email you journal with."
      : "Welcome back, trader. Let's get you in.";

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/dashboard");
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate("/dashboard");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleSignUp = async () => {
    if (!email || password.length < 6) { toast.error("Enter your email and a password of at least 6 characters."); return; }
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    setLoading(false);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Account created! You can now sign in.");
    }
  };

  const handleSignIn = async () => {
    if (!email || !password) { toast.error("Enter your email and password."); return; }
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Welcome back!");
    }
  };

  return (
    <div className="min-h-screen bg-background/80 flex items-center justify-center p-4 relative">
      <div className="absolute top-4 right-4 z-50 flex gap-2">
        <ShaderSelector />
        <ThemeToggle />
      </div>
      <Card className="w-full max-w-md p-8 bg-card border-border">
        <div className="flex flex-col items-center mb-2">
          <CoachBlob
            mood={blobMood}
            message={blobLine}
            size={112}
            gaze={field === "email" ? { x: 10, y: 10 } : undefined}
          />
        </div>
        <div className="text-center mb-8 brand-entrance">
          <img src={pipfolioLogo} alt="Pipfolio" className="brand-mark mx-auto mb-4" fetchPriority="high" />
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Pipfolio
          </h1>
          <p className="text-muted-foreground">Track your trading journey</p>
        </div>

        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <div className="space-y-4" onKeyDown={e => { if (e.key === "Enter" && !loading) void handleSignIn(); }}>
              <div className="space-y-2">
                <Label htmlFor="signin-email">Email</Label>
                <Input
                  id="signin-email"
                  type="email"
                  onFocus={() => setField("email")}
                  onBlur={() => setField(null)}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="signin-password">Password</Label>
                <Input
                  id="signin-password"
                  type="password"
                  onFocus={() => setField("password")}
                  onBlur={() => setField(null)}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <Button
                type="button"
                onClick={handleSignIn}
                variant="premium"
                className="w-full"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="signup">
            <div className="space-y-4" onKeyDown={e => { if (e.key === "Enter" && !loading) void handleSignUp(); }}>
              <div className="space-y-2">
                <Label htmlFor="signup-email">Email</Label>
                <Input
                  id="signup-email"
                  type="email"
                  onFocus={() => setField("email")}
                  onBlur={() => setField(null)}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  type="password"
                  onFocus={() => setField("password")}
                  onBlur={() => setField(null)}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <Button
                type="button"
                onClick={handleSignUp}
                variant="premium"
                className="w-full"
                disabled={loading}
              >
                {loading ? "Creating account..." : "Create Account"}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};

export default Auth;
