import { redirect } from "next/navigation";
import { createClient, getCurrentProfile, getSystemSettings } from "@/lib/supabase/server";
import { needsAgentOnboarding } from "@/lib/onboarding";
import { Sidebar, MobileNav } from "@/components/layout/app-nav";
import { Header } from "@/components/layout/header";
import { Toaster } from "@/components/ui/sonner";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const profile = await getCurrentProfile();
  if (!profile || profile.status !== "active") redirect("/login");

  const settings = await getSystemSettings();
  if (settings?.maintenance_mode && profile.role !== "admin") {
    redirect("/login?maintenance=1");
  }

  if (needsAgentOnboarding(profile)) {
    redirect("/onboarding");
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar profile={profile} />
      <div className="flex min-h-screen flex-1 flex-col pb-16 lg:pb-0">
        <Header profile={profile} />
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
      <MobileNav profile={profile} />
      <Toaster richColors position="top-center" />
    </div>
  );
}
