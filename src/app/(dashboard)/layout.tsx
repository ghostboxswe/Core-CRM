import { redirect } from "next/navigation";
import { createClient, getCurrentProfile, getSystemSettings } from "@/lib/supabase/server";
import { needsAgentOnboarding } from "@/lib/onboarding";
import { Sidebar, MobileNav } from "@/components/layout/app-nav";
import { Header } from "@/components/layout/header";
import { QuickCaptureFab } from "@/components/layout/quick-capture-fab";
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

  let dealsQuery = supabase
    .from("deals")
    .select("id, updated_at, organization:organizations(name)")
    .not("stage", "like", "closed%")
    .order("updated_at", { ascending: false })
    .limit(8);
  if (profile.role !== "admin") {
    dealsQuery = dealsQuery.eq("assigned_agent_id", profile.id);
  }
  const { data: recentDeals } = await dealsQuery;
  const orgName = (d: NonNullable<typeof recentDeals>[number]) => {
    const org = d.organization as
      | { name?: string }
      | { name?: string }[]
      | null;
    return (Array.isArray(org) ? org[0]?.name : org?.name) ?? "Deal";
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar profile={profile} />
      <div className="flex min-h-screen flex-1 flex-col pb-16 lg:pb-0">
        <Header profile={profile} />
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
      <MobileNav profile={profile} />
      <QuickCaptureFab
        profileId={profile.id}
        recentDeals={(recentDeals ?? []).map((d) => ({
          id: d.id,
          name: orgName(d),
        }))}
      />
      <Toaster richColors position="top-center" />
    </div>
  );
}
