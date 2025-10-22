import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Sparkles, ShieldCheck } from "lucide-react";
import { supabase as client } from "@/integrations/supabase/client";
import LoginLeftAnimation from "@/components/LoginLeftAnimation";

const COLLEGES = [
  "VJIT - Vidya Jyothi Institute of Technology",
  "IIIT Hyderabad - International Institute of Information Technology",
  "JNTUH - Jawaharlal Nehru Technological University",
  "OU - Osmania University",
  "CBIT - Chaitanya Bharathi Institute of Technology",
  "VNRVJIET - Vallurupalli Nageswara Rao Vignana Jyothi Institute",
  "MLRIT - Marri Laxman Reddy Institute of Technology",
  "BVRIT - BV Raju Institute of Technology",
];

const Auth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [adminCollege, setAdminCollege] = useState("");

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) throw error;

      toast({
        title: "Success!",
        description: "Account created successfully. You can now log in.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isAdminLogin && !adminCollege) {
      toast({
        title: "College required",
        description: "Please select a college for admin login",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const isSuper = isAdminLogin && email === 'admin@college.in' && password === 'college123';

      // First attempt normal sign in
      let { error, data } = await supabase.auth.signInWithPassword({ email, password });

      // If super admin and login failed, create/ensure then retry
      if (error && isSuper) {
        try {
          await supabase.functions.invoke('ensure-prototype-accounts', {
            body: { superEmail: email, superPassword: password, college: adminCollege || 'IIIT Hyderabad' },
          });
        } catch {}
        const retry = await supabase.auth.signInWithPassword({ email, password });
        error = retry.error; data = retry.data;
      }

      // If still failing and super admin, try to sign up (works when email confirmation is disabled)
      if (error && isSuper) {
        try {
          await supabase.auth.signUp({ email, password, options: { data: { full_name: 'Super Admin' } } });
        } catch {}
        const retry2 = await supabase.auth.signInWithPassword({ email, password });
        error = retry2.error; data = retry2.data;
      }

      if (error) throw error;

      // If admin login, allow super credentials OR app_metadata role
      if (isAdminLogin && data.user) {
        const superEmail = 'admin@college.in';
        const superPass = 'college123';
        const metaCollege = (data.user.user_metadata as any)?.college;
        const chosen = adminCollege || metaCollege || 'IIIT Hyderabad';

        if (email === superEmail && password === superPass) {
          // Super admin bypass: no role check required
          localStorage.setItem('adminCollege', chosen);
        } else {
          const roles = (data.user.app_metadata as any)?.roles || [];
          if (!Array.isArray(roles) || !roles.includes('admin')) {
            await supabase.auth.signOut();
            toast({ title: 'Access denied', description: "You don't have admin privileges", variant: 'destructive' });
            return;
          }
          localStorage.setItem('adminCollege', chosen);
        }
      }

      toast({
        title: "Welcome back!",
        description: isAdminLogin ? `Logged in as ${adminCollege} Admin` : "Logged in successfully.",
      });
      
      navigate("/dashboard");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10">
      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-screen">
        {/* Left: Animation (visible on lg+) */}
        <div className="order-2 lg:order-1">
          <LoginLeftAnimation />
        </div>

        {/* Right: Auth panel (unchanged form) */}
        <div className="order-1 lg:order-2 flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="flex items-center justify-center gap-2 mb-4">
                <div className="bg-gradient-to-br from-primary to-accent p-3 rounded-2xl shadow-lg">
                  <BookOpen className="h-8 w-8 text-white" />
                </div>
                <Sparkles className="h-6 w-6 text-accent" />
              </div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Bookshelf AI Portal
              </h1>
              <p className="text-muted-foreground mt-2">
                Smart document processing for students and educators
              </p>
            </div>

            <Card className="shadow-xl border-primary/10">
              <CardHeader>
                <CardTitle>Welcome</CardTitle>
                <CardDescription>Sign in or create a new account to get started</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="signin" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="signin">Sign In</TabsTrigger>
                    <TabsTrigger value="signup">Sign Up</TabsTrigger>
                  </TabsList>

                  <TabsContent value="signin">
                    <form onSubmit={handleSignIn} className="space-y-4">
                      <div className="flex items-center justify-between mb-4">
                        <Label className="text-sm font-medium">Login Type</Label>
                        <Button
                          type="button"
                          variant={isAdminLogin ? "default" : "outline"}
                          size="sm"
                          onClick={() => setIsAdminLogin(!isAdminLogin)}
                          className={isAdminLogin ? "bg-gradient-to-r from-primary to-accent" : ""}
                        >
                          <ShieldCheck className="h-4 w-4 mr-2" />
                          {isAdminLogin ? "Admin Login" : "Student Login"}
                        </Button>
                      </div>

                      {isAdminLogin && (
                        <div className="space-y-2">
                          <Label htmlFor="admin-college">Select Your College</Label>
                          <Select value={adminCollege} onValueChange={setAdminCollege}>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose college..." />
                            </SelectTrigger>
                            <SelectContent>
                              {COLLEGES.map((college) => (
                                <SelectItem key={college} value={college}>
                                  {college}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="signin-email">Email</Label>
                        <Input
                          id="signin-email"
                          type="email"
                          placeholder="your@email.com"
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
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                      </div>
                      <Button
                        type="submit"
                        className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
                        disabled={loading}
                      >
                        {loading ? "Signing in..." : "Sign In"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        disabled={loading}
                        onClick={async () => {
                          try {
                            await client.functions.invoke('ensure-prototype-accounts', { body: {} });
                          } catch {}
                          const email = import.meta.env.VITE_GUEST_EMAIL || 'guest@gmail.com';
                          const password = import.meta.env.VITE_GUEST_PASSWORD || 'guest123';
                          const { error } = await client.auth.signInWithPassword({ email, password });
                          if (!error) navigate('/dashboard');
                        }}
                      >
                        Continue as Guest
                      </Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="signup">
                    <form onSubmit={handleSignUp} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="fullname">Full Name</Label>
                        <Input
                          id="fullname"
                          type="text"
                          placeholder="John Doe"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-email">Email</Label>
                        <Input
                          id="signup-email"
                          type="email"
                          placeholder="your@email.com"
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
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          minLength={6}
                        />
                      </div>
                      <Button
                        type="submit"
                        className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
                        disabled={loading}
                      >
                        {loading ? "Creating account..." : "Create Account"}
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
