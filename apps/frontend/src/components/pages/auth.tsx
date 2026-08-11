"use client";
import { Sparkles } from "lucide-react";
import { FaSquareGithub } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export default function AuthPage() {
  async function login(provider: "google" | "github") {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/oauth?next=/dashboard`,
      },
    });

    if (error) {
      alert("Error logging in: " + error.message);
    }
  }

  return (
    <main className="min-h-screen bg-[#030405] text-slate-100 flex items-center justify-center px-4 py-10">
      <div className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/95 p-8 shadow-[0_35px_120px_-40px_rgba(0,0,0,0.75)]">
        <div className="absolute inset-x-0 -top-20 h-52 bg-linear-to-br from-sky-500/20 via-violet-500/10 to-transparent blur-3xl" />
        <div className="relative space-y-6">
          <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.35em] text-slate-300">
              <Sparkles className="h-4 w-4 text-sky-400" />
              Perplexity clone
            </div>
            <h1 className="mt-6 text-3xl font-semibold text-white">Continue with your account</h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Sign in to ask questions, track conversations, and browse answers powered by search.
            </p>
          </div>

          <div className="space-y-4">
            <Button
              onClick={() => login("google")}
              className="w-full justify-center rounded-3xl bg-[#1f4d8b] px-4 py-4 text-sm font-semibold text-white transition hover:bg-[#2156a6]"
            >
              <FcGoogle className="h-5 w-5" />
              Continue with Google
            </Button>

            <Button
              onClick={() => login("github")}
              variant="secondary"
              className="w-full justify-center rounded-3xl bg-slate-900 px-4 py-4 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <FaSquareGithub className="h-5 w-5" />
              Continue with GitHub
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
