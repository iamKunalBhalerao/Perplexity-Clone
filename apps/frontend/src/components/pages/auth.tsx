"use client";
import React from "react";
import { Sparkles } from "lucide-react";
import { FaSquareGithub } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

export default function AuthPage() {
  async function login(provider: "google" | "github") {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: provider,
      options: {
        // Exchange the OAuth code for a server-side session before loading the
        // protected dashboard page.
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      alert("Error logging in: " + error.message);
    } else {
      // OAuth requires a full-page redirect to the provider.
      window.location.assign(data.url || "/dashboard");
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-4">
      <Card className="w-full max-w-md border-border shadow-2xl shadow-black/20">
        <CardHeader className="text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full border border-border bg-background mx-auto">
            <Sparkles className="h-7 w-7 text-foreground" />
          </div>
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Welcome back
          </CardTitle>
          <CardDescription className="mt-2">
            Continue with your account
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <Button
            onClick={() => login("google")}
            className="w-full justify-center py-6 gap-3 rounded-xl bg-[#003486] text-white hover:bg-[#0035a8] focus:ring-[#001d4d]"
          >
            <FcGoogle className="h-5 w-5" />
            Login with Google
          </Button>

          <Button
            onClick={() => login("github")}
            variant="secondary"
            className="w-full justify-center py-6 gap-3 rounded-xl bg-[#111111] text-white hover:bg-[#131313] focus:ring-[#262626]"
          >
            <FaSquareGithub className="h-5 w-5" />
            Login with GitHub
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
