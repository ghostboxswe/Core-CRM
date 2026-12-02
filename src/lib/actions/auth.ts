"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getCurrentProfile, requireProfile } from "@/lib/supabase/server";
import { needsAgentOnboarding } from "@/lib/onboarding";
import { fetchSystemSettings } from "@/lib/system-settings";
import { getRequestAppUrl } from "@/lib/app-url";
import { logActivity } from "@/lib/actions/shared";

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  const profile = await getCurrentProfile();
  if (!profile) {
    await supabase.auth.signOut();
    return { error: "No profile found for this account. Contact your administrator." };
  }

  if (profile.status !== "active") {
    await supabase.auth.signOut();
    return { error: "Your account is inactive. Contact your administrator." };
  }

  const settings = await fetchSystemSettings();
  if (settings?.maintenance_mode && profile.role !== "admin") {
    await supabase.auth.signOut();
    return {
      error:
        settings.maintenance_message ??
        "System is in maintenance mode. Only administrators can sign in.",
    };
  }

  if (needsAgentOnboarding(profile)) {
    redirect("/onboarding");
  }

  redirect("/dashboard");
}

export async function completeAgentOnboarding(data: {
  first_name: string;
  last_name: string;
  phone?: string;
  password: string;
}) {
  const supabase = await createClient();
  const profile = await requireProfile();

  if (profile.role !== "agent") {
    return { error: "Onboarding is only required for agents" };
  }

  const first_name = data.first_name.trim();
  const last_name = data.last_name.trim();
  const password = data.password;
  if (!first_name || !last_name) {
    return { error: "First and last name are required" };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters" };
  }

  const { error: passwordError } = await supabase.auth.updateUser({ password });
  if (passwordError) return { error: passwordError.message };

  const { error } = await supabase
    .from("profiles")
    .update({
      first_name,
      last_name,
      phone: data.phone?.trim() || null,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq("id", profile.id);

  if (error) return { error: error.message };

  await logActivity("profile", profile.id, "onboarding_completed");
  revalidatePath("/dashboard");
  revalidatePath("/onboarding");
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function requestPasswordReset(email: string) {
  const supabase = await createClient();
  const appUrl = await getRequestAppUrl();
  const redirectTo = `${appUrl}/auth/callback?next=${encodeURIComponent("/reset-password")}`;

  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo }
  );
  if (error) return { error: error.message };
  return { success: true as const };
}

export async function updatePassword(password: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Your reset link has expired. Request a new one." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters" };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  redirect("/dashboard");
}
