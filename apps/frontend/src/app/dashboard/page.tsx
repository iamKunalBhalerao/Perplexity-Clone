import DashboardPage from "@/components/pages/dashboard";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function Dashboard() {
  // const supabase = await createClient();
  // const {
  //   data: { user },
  //   error,
  // } = await supabase.auth.getUser();

  // if (error || !user) {
  //   redirect("/auth");
  // }
  return (
    <main>
      <DashboardPage />
    </main>
  );
}
