import type { Profile } from "@/types/database";

export function needsAgentOnboarding(profile: Profile): boolean {
  return profile.role === "agent" && !profile.onboarding_completed_at;
}

export function getOnboardingLabel(profile: Profile): string {
  if (profile.role === "admin") return "Not required";
  if (!profile.onboarding_completed_at) return "Pending";
  return "Complete";
}
