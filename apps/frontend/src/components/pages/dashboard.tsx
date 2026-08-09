"use client";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchUser() {
      const supabase = createClient();
      const { data, error } = await supabase.auth.getUser();

      if (error) {
        setError(error.message);
        return;
      }

      if (!data.user) {
        router.replace("/auth");
        return;
      }

      setUser(data.user);
    }

    fetchUser();
  }, [router]);

  return (
    <div>
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <p className="mt-4 text-lg">Welcome, {user?.email}</p>
      {error && <p className="mt-4 text-red-600">{error}</p>}
    </div>
  );
}
