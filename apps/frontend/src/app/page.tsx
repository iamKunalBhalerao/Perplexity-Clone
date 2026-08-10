import { LogoutButton } from "@/components/logout-button";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/auth");
  }
  return (
    <div className="h-screen w-full flex flex-col gap-4 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <h1 className="text-6xl text-center">Welcome to Perplexity.</h1>
      <p className="text-2xl text-center">{user.email}</p>
      <LogoutButton />
    </div>
  );
}
