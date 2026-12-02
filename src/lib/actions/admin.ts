"use server";

import { revalidatePath } from "next/cache";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { deliverOnboardingEmail } from "@/lib/onboarding-email";
import { generateTempPassword, logActivity } from "@/lib/actions/shared";
import type { DealStage, UserRole, UserStatus } from "@/types/database";

export async function updateProfile(
  id: string,
  data: Partial<{
    first_name: string;
    last_name: string;
    phone: string;
    role: UserRole;
    status: UserStatus;
    licensed: boolean;
  }>
) {
  const supabase = await createClient();
  const profile = await requireProfile();
  if (profile.role !== "admin" && profile.id !== id) {
    return { error: "Unauthorized" };
  }
  if (profile.role !== "admin") {
    delete data.role;
    delete data.status;
    delete data.licensed;
  }
  const { error } = await supabase.from("profiles").update(data).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin");
  return { success: true };
}

export async function resetAgentOnboarding(id: string) {
  const supabase = await createClient();
  const profile = await requireProfile();
  if (profile.role !== "admin") return { error: "Unauthorized" };

  const { data: target, error: fetchError } = await supabase
    .from("profiles")
    .select("id, role, first_name, last_name")
    .eq("id", id)
    .single();

  if (fetchError || !target) {
    return { error: fetchError?.message ?? "Team member not found" };
  }

  if (target.role !== "agent") {
    return { error: "Onboarding reset only applies to agents" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed_at: null })
    .eq("id", id);

  if (error) return { error: error.message };

  await logActivity("profile", id, "onboarding_reset", {
    reset_by: profile.id,
  });
  revalidatePath("/admin");
  revalidatePath("/onboarding");
  return { success: true };
}

export async function sendAgentOnboarding(id: string) {
  const supabase = await createClient();
  const profile = await requireProfile();
  if (profile.role !== "admin") return { error: "Unauthorized" };

  const { data: target, error: fetchError } = await supabase
    .from("profiles")
    .select("id, role, email, first_name, last_name, status, onboarding_completed_at")
    .eq("id", id)
    .single();

  if (fetchError || !target) {
    return { error: fetchError?.message ?? "Team member not found" };
  }

  if (target.role !== "agent") {
    return { error: "Onboarding emails only apply to agents" };
  }

  if (target.status !== "active") {
    return { error: "Agent must be active before sending onboarding" };
  }

  if (target.onboarding_completed_at) {
    const { error: resetError } = await supabase
      .from("profiles")
      .update({ onboarding_completed_at: null })
      .eq("id", id);
    if (resetError) return { error: resetError.message };
  }

  const delivery = await deliverOnboardingEmail(
    target.email,
    target.first_name
  );

  if (!delivery.ok && !delivery.link) {
    return { error: delivery.reason };
  }

  if (delivery.ok) {
    await logActivity("profile", id, "onboarding_sent", {
      email: target.email,
      method: delivery.method,
      sent_by: profile.id,
    });
    revalidatePath("/admin");
    revalidatePath("/onboarding");
    return {
      success: true,
      emailed: true,
      method: delivery.method,
      link: delivery.link,
    };
  }

  await logActivity("profile", id, "onboarding_sent", {
    email: target.email,
    method: "manual_link",
    sent_by: profile.id,
    reason: delivery.reason,
  });
  revalidatePath("/admin");
  revalidatePath("/onboarding");
  return {
    success: true,
    emailed: false,
    link: delivery.link,
    reason: delivery.reason,
    code: delivery.code,
    authCallbackUrl: delivery.authCallbackUrl,
  };
}

export async function updateSystemSettings(data: {
  maintenance_mode?: boolean;
  backup_enabled?: boolean;
  company_name?: string;
  company_tagline?: string;
  support_email?: string | null;
  maintenance_message?: string;
  allow_agent_exports?: boolean;
  allow_agent_delete_deals?: boolean;
  require_licensed_agents?: boolean;
  activity_log_enabled?: boolean;
  auto_assign_new_leads?: boolean;
  default_lead_agent_id?: string | null;
  default_deal_stage?: DealStage;
}) {
  const supabase = await createClient();
  const profile = await requireProfile();
  if (profile.role !== "admin") return { error: "Unauthorized" };
  const { error } = await supabase
    .from("system_settings")
    .update(data)
    .eq("id", 1);
  if (error) return { error: error.message };
  revalidatePath("/admin");
  revalidatePath("/login");
  return { success: true };
}

export async function exportAllData() {
  const supabase = await createClient();
  const profile = await requireProfile();
  if (profile.role !== "admin") return { error: "Unauthorized" };

  const [deals, contacts, tasks, leads, profiles, organizations, events] =
    await Promise.all([
      supabase.from("deals").select("*, organization:organizations(*)"),
      supabase.from("contacts").select("*"),
      supabase.from("tasks").select("*"),
      supabase.from("leads").select("*"),
      supabase.from("profiles").select("*"),
      supabase.from("organizations").select("*"),
      supabase.from("calendar_events").select("*"),
    ]);

  return {
    exported_at: new Date().toISOString(),
    deals: deals.data ?? [],
    contacts: contacts.data ?? [],
    tasks: tasks.data ?? [],
    leads: leads.data ?? [],
    profiles: profiles.data ?? [],
    organizations: organizations.data ?? [],
    calendar_events: events.data ?? [],
  };
}

export async function createTeamMember(data: {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  licensed?: boolean;
  password?: string;
}) {
  const profile = await requireProfile();
  if (profile.role !== "admin") return { error: "Unauthorized" };

  const email = data.email.trim().toLowerCase();
  if (!email || !data.first_name.trim() || !data.last_name.trim()) {
    return { error: "Name and email are required" };
  }

  if (data.password?.trim() && data.password.trim().length < 8) {
    return { error: "Temporary password must be at least 8 characters" };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    return { error: "A team member with this email already exists" };
  }

  try {
    const { createAdminClient } = await import("@/lib/supabase/admin");
    const admin = createAdminClient();
    const isAgent = data.role === "agent";
    const password = isAgent
      ? data.password?.trim() || generateTempPassword()
      : data.password?.trim() ||
        process.env.DEFAULT_TEAM_PASSWORD ||
        "CoreSupport2026!";

    const { data: authUser, error: authError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          first_name: data.first_name.trim(),
          last_name: data.last_name.trim(),
        },
      });

    if (authError || !authUser.user) {
      return { error: authError?.message ?? "Failed to create user" };
    }

    const { error: profileError } = await admin
      .from("profiles")
      .update({
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        role: data.role,
        status: "active",
        licensed: data.licensed ?? false,
      })
      .eq("id", authUser.user.id);

    if (profileError) {
      return { error: profileError.message };
    }

    await logActivity("profile", authUser.user.id, "created", {
      email,
      role: data.role,
      temp_password_set: isAgent,
    });
    revalidatePath("/admin");
    return {
      success: true as const,
      ...(isAgent ? { tempPassword: password } : {}),
    };
  } catch {
    return {
      error:
        "Unable to create team member. Ensure SUPABASE_SERVICE_ROLE_KEY is set in .env.local",
    };
  }
}

export async function setAgentTempPassword(
  id: string,
  password?: string
) {
  const supabase = await createClient();
  const profile = await requireProfile();
  if (profile.role !== "admin") return { error: "Unauthorized" };

  const { data: target, error: fetchError } = await supabase
    .from("profiles")
    .select("id, role, email, first_name, last_name")
    .eq("id", id)
    .single();

  if (fetchError || !target) {
    return { error: fetchError?.message ?? "Team member not found" };
  }

  if (target.role !== "agent") {
    return { error: "Temporary passwords can only be set for agents" };
  }

  const tempPassword = password?.trim() || generateTempPassword();
  if (tempPassword.length < 8) {
    return { error: "Temporary password must be at least 8 characters" };
  }

  try {
    const { createAdminClient } = await import("@/lib/supabase/admin");
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.updateUserById(id, {
      password: tempPassword,
    });

    if (error) return { error: error.message };

    await logActivity("profile", id, "temp_password_set", {
      email: target.email,
      set_by: profile.id,
    });
    revalidatePath("/admin");
    return {
      success: true as const,
      tempPassword,
      agentName: `${target.first_name} ${target.last_name}`.trim(),
      agentEmail: target.email,
    };
  } catch {
    return {
      error:
        "Unable to set temporary password. Ensure SUPABASE_SERVICE_ROLE_KEY is set in .env.local",
    };
  }
}
