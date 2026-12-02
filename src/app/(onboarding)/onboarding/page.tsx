import { getCurrentProfile, getSystemSettings } from "@/lib/supabase/server";
import { AgentOnboarding } from "@/components/onboarding/agent-onboarding";

export default async function OnboardingPage() {
  const profile = await getCurrentProfile();
  const settings = await getSystemSettings();

  if (!profile) return null;

  return (
    <AgentOnboarding
      profile={profile}
      companyName={settings?.company_name ?? "Core Support Peer Solutions"}
      companyTagline={
        settings?.company_tagline ??
        "Connection Without Judgment … Support Without Fear"
      }
    />
  );
}
