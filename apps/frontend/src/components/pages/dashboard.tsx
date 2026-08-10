import type { User } from "@supabase/supabase-js";

export default function DashboardPage({ user }: { user: User }) {

  return (
    <div>
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <p className="mt-4 text-lg">Welcome, {user?.email}</p>
    </div>
  );
}
