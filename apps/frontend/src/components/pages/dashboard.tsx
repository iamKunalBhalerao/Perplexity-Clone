"use client";
import axios from "axios";
import { createClient } from "@/lib/supabase/client";
import { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { BACKEND_URL } from "@/config/config";

const supabase = createClient();

interface DashboardData {
  userId: string;
  message: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) return;

      setUser(data.user);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      const response = await axios.get(`${BACKEND_URL}/convo/conversations`, {
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
      });
      setData({
        userId: data.user?.id || "",
        message: "Hello, this is your dashboard!",
      });
    }

    loadDashboard();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <p className="mt-4 text-lg">Welcome, {user?.email}</p>
      <p>{data?.message}</p>
    </div>
  );
}
