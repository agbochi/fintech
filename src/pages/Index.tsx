import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { User, Session } from '@supabase/supabase-js';
import { ArrowRight, Shield, CreditCard, Smartphone, TrendingUp } from "lucide-react";

const Index = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (user) {
    // If user is logged in, redirect to dashboard
    navigate("/dashboard");
    return null;
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-green-400/5" />
      
      <div className="relative z-10">
        <header className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-green-400 bg-clip-text text-transparent">
              FinanceFlow
            </h1>
            <Button onClick={() => navigate("/auth")} variant="outline">
              Get Started
            </Button>
          </div>
        </header>

        <main className="container mx-auto px-4 py-12">
          <div className="text-center mb-16">
            <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-green-400 to-primary bg-clip-text text-transparent">
              Your Money,
              <br />
              Simplified
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Take control of your finances with our secure, fast, and intuitive digital wallet. 
              Send, receive, and manage your money with confidence.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                className="bg-gradient-to-r from-primary to-green-400 hover:opacity-90 shadow-lg"
                onClick={() => navigate("/auth")}
              >
                Create Account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button variant="outline" size="lg" onClick={() => navigate("/auth")}>
                Sign In
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            <Card className="border-border bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <Shield className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Bank-Level Security</CardTitle>
                <CardDescription>
                  Your money and data are protected with military-grade encryption
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-border bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <CreditCard className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Instant Transfers</CardTitle>
                <CardDescription>
                  Send money to anyone, anywhere, instantly with zero fees
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-border bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <Smartphone className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Mobile First</CardTitle>
                <CardDescription>
                  Manage your finances on the go with our responsive design
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          <div className="text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
            <p className="text-muted-foreground mb-8">
              Join thousands of users who trust FinanceFlow with their money
            </p>
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-primary to-green-400 hover:opacity-90"
              onClick={() => navigate("/auth")}
            >
              Open Your Account Today
            </Button>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Index;
