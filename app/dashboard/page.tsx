import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-helpers";
import { DashboardView } from "@/components/dashboard-view";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return <DashboardView user={user} />;
}




