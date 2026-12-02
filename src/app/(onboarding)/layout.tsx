import { redirect } from "next/navigation";
import { createClient, getCurrentProfile, getSystemSettings } from "@/lib/supabase/server";
import { needsAgentOnboarding } from "@/lib/onboarding";
import { Toaster } from "@/components/ui/sonner";

export default async function OnboardingLayout({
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

  if (profile.role === "admin" || !needsAgentOnboarding(profile)) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-brand-navy">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--brand-teal)_0%,_transparent_50%)] opacity-10" />
      <div className="relative flex min-h-screen items-center justify-center p-4 py-10">
        {children}
      </div>
      <Toaster richColors position="top-center" />
    </div>
  );
}
