import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { needsAgentOnboarding } from "@/lib/onboarding";
import { fetchSystemSettings } from "@/lib/system-settings";
import { LoginForm } from "@/components/auth/login-form";
import { BrandLogo } from "@/components/layout/brand-logo";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ maintenance?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const params = await searchParams;
  const maintenance = params.maintenance === "1";
  const settings = await fetchSystemSettings();

  if (user) {
    const profile = await getCurrentProfile();
    const blockedByMaintenance =
      settings?.maintenance_mode && profile?.role !== "admin";
    if (profile?.status === "active" && !blockedByMaintenance) {
      redirect(needsAgentOnboarding(profile) ? "/onboarding" : "/dashboard");
    }
    // Inactive or maintenance-blocked users stay on the login page.
  }
  const companyName = settings?.company_name ?? "Core Support Peer Solutions";
  const tagline =
    settings?.company_tagline ??
    "Connection Without Judgment … Support Without Fear";
  const maintenanceMessage =
    settings?.maintenance_message ??
    "System is in maintenance mode. Only administrators can sign in.";

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-navy p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--brand-teal)_0%,_transparent_50%)] opacity-10" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo size="lg" showText={false} className="mb-4" />
          <h1 className="font-brand-serif text-2xl font-bold text-white">
            Welcome To{" "}
            <span className="text-brand-teal">{companyName}</span>
          </h1>
          <p className="mt-2 text-sm text-brand-teal-muted">{tagline}</p>
        </div>
        <div className="rounded-2xl border border-brand-navy-light bg-brand-navy-light/80 p-6 shadow-xl backdrop-blur">
          {maintenance && (
            <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
              {maintenanceMessage}
            </div>
          )}
          <LoginForm />
          {settings?.support_email && (
            <p className="mt-6 text-center text-xs text-brand-teal-muted/70">
              Need help?{" "}
              <a
                href={`mailto:${settings.support_email}`}
                className="text-brand-teal hover:underline"
              >
                {settings.support_email}
              </a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
