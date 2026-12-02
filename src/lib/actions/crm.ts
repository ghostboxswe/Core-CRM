"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getCurrentProfile, requireProfile } from "@/lib/supabase/server";
import { needsAgentOnboarding } from "@/lib/onboarding";
import {
  fetchSystemSettings,
  resolveDefaultDealStage,
  resolveLeadAssignment,
  validateLicensedAssignment,
} from "@/lib/system-settings";
import { deliverOnboardingEmail } from "@/lib/onboarding-email";
import type {
  DealContactRole,
  DealStage,
  LeadStatus,
  TaskPriority,
  TaskStatus,
  UserRole,
  UserStatus,
} from "@/types/database";

async function logActivity(
  entityType: string,
  entityId: string,
  action: string,
  details?: Record<string, unknown>
) {
  const settings = await fetchSystemSettings();
  if (settings && !settings.activity_log_enabled) return;

  const supabase = await createClient();
  const profile = await requireProfile();
  await supabase.from("activity_log").insert({
    user_id: profile.id,
    entity_type: entityType,
    entity_id: entityId,
    action,
    details: details ?? null,
  });
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  const profile = await getCurrentProfile();
  if (profile && needsAgentOnboarding(profile)) {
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

export async function createOrganization(data: {
  name: string;
  state?: string;
  employee_size?: string;
  notes?: string;
}) {
  const supabase = await createClient();
  const { data: org, error } = await supabase
    .from("organizations")
    .insert(data)
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("organization", org.id, "created");
  revalidatePath("/contacts");
  revalidatePath("/deals");
  return { data: org };
}

export async function createContact(data: {
  name: string;
  description?: string;
  email?: string;
  phone?: string;
  organization_id?: string;
}) {
  const supabase = await createClient();
  const profile = await requireProfile();
  const { data: contact, error } = await supabase
    .from("contacts")
    .insert({ ...data, created_by: profile.id })
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("contact", contact.id, "created");
  revalidatePath("/contacts");
  return { data: contact };
}

export async function updateContact(
  id: string,
  data: Partial<{
    name: string;
    description: string;
    email: string;
    phone: string;
    organization_id: string;
  }>
) {
  const supabase = await createClient();
  const { error } = await supabase.from("contacts").update(data).eq("id", id);
  if (error) return { error: error.message };
  await logActivity("contact", id, "updated", data);
  revalidatePath("/contacts");
  return { success: true };
}

export async function createDeal(data: {
  organization_id: string;
  assigned_agent_id: string;
  stage?: DealStage;
  notes?: string;
  next_step?: string;
  next_step_due?: string;
  last_contacted?: string;
  barriers?: string;
  ideal_close_date?: string;
}) {
  const settings = await fetchSystemSettings();
  const licensedError = await validateLicensedAssignment(data.assigned_agent_id);
  if (licensedError) return licensedError;

  const supabase = await createClient();
  const { data: deal, error } = await supabase
    .from("deals")
    .insert({
      ...data,
      stage: data.stage ?? resolveDefaultDealStage(settings),
    })
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("deal", deal.id, "created");
  revalidatePath("/deals");
  revalidatePath("/dashboard");
  return { data: deal };
}

export async function updateDeal(
  id: string,
  data: Partial<{
    organization_id: string;
    assigned_agent_id: string;
    stage: DealStage;
    notes: string;
    next_step: string;
    next_step_due: string;
    last_contacted: string;
    barriers: string;
    ideal_close_date: string;
  }>
) {
  if (data.assigned_agent_id) {
    const licensedError = await validateLicensedAssignment(data.assigned_agent_id);
    if (licensedError) return licensedError;
  }

  const supabase = await createClient();
  const { error } = await supabase.from("deals").update(data).eq("id", id);
  if (error) return { error: error.message };
  await logActivity("deal", id, "updated", data);
  revalidatePath("/deals");
  revalidatePath(`/deals/${id}`);
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateDealStage(id: string, stage: DealStage) {
  return updateDeal(id, { stage });
}

export async function setDealContact(
  dealId: string,
  contactId: string,
  role: DealContactRole
) {
  const supabase = await createClient();
  const { error } = await supabase.from("deal_contacts").upsert(
    { deal_id: dealId, contact_id: contactId, role },
    { onConflict: "deal_id,role" }
  );
  if (error) return { error: error.message };
  revalidatePath(`/deals/${dealId}`);
  return { success: true };
}

export async function createTask(data: {
  description: string;
  assigned_to: string;
  due_date?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  notes?: string;
  deal_id?: string;
}) {
  const supabase = await createClient();
  const profile = await requireProfile();
  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      priority: "medium",
      status: "open",
      ...data,
      created_by: profile.id,
    })
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("task", task.id, "created");
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { data: task };
}

export async function updateTask(
  id: string,
  data: Partial<{
    description: string;
    assigned_to: string;
    due_date: string;
    priority: TaskPriority;
    status: TaskStatus;
    notes: string;
    deal_id: string;
  }>
) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update(data).eq("id", id);
  if (error) return { error: error.message };
  await logActivity("task", id, "updated", data);
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function createCalendarEvent(data: {
  title: string;
  start_at: string;
  end_at: string;
  agent_id: string;
  deal_id?: string;
  notes?: string;
}) {
  const supabase = await createClient();
  const { data: event, error } = await supabase
    .from("calendar_events")
    .insert(data)
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("calendar_event", event.id, "created");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { data: event };
}

export async function deleteCalendarEvent(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function createLead(data: {
  name: string;
  email?: string;
  phone?: string;
  organization_name?: string;
  state?: string;
  source?: string;
  notes?: string;
  assigned_agent_id: string;
}) {
  const settings = await fetchSystemSettings();
  const assignedAgentId = resolveLeadAssignment(settings, data.assigned_agent_id);
  const licensedError = await validateLicensedAssignment(assignedAgentId);
  if (licensedError) return licensedError;

  const supabase = await createClient();
  const { data: lead, error } = await supabase
    .from("leads")
    .insert({ status: "new", ...data, assigned_agent_id: assignedAgentId })
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("lead", lead.id, "created");
  revalidatePath("/leads");
  return { data: lead };
}

export async function updateLead(
  id: string,
  data: Partial<{
    name: string;
    email: string;
    phone: string;
    organization_name: string;
    state: string;
    source: string;
    status: LeadStatus;
    notes: string;
    assigned_agent_id: string;
  }>
) {
  if (data.assigned_agent_id) {
    const licensedError = await validateLicensedAssignment(data.assigned_agent_id);
    if (licensedError) return licensedError;
  }

  const supabase = await createClient();
  const { error } = await supabase.from("leads").update(data).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/leads");
  return { success: true };
}

export async function convertLeadToDeal(leadId: string) {
  const supabase = await createClient();
  const profile = await requireProfile();

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*")
    .eq("id", leadId)
    .single();
  if (leadError || !lead) return { error: leadError?.message ?? "Lead not found" };

  const { data: org, error: orgError } = await supabase
    .from("organizations")
    .insert({
      name: lead.organization_name || lead.name,
      state: lead.state,
    })
    .select()
    .single();
  if (orgError) return { error: orgError.message };

  const settings = await fetchSystemSettings();
  const { data: deal, error: dealError } = await supabase
    .from("deals")
    .insert({
      organization_id: org.id,
      assigned_agent_id: lead.assigned_agent_id || profile.id,
      stage: resolveDefaultDealStage(settings),
      notes: lead.notes,
    })
    .select()
    .single();
  if (dealError) return { error: dealError.message };

  await supabase
    .from("leads")
    .update({ status: "converted", converted_deal_id: deal.id })
    .eq("id", leadId);

  await logActivity("lead", leadId, "converted", { deal_id: deal.id });
  revalidatePath("/leads");
  revalidatePath("/deals");
  return { data: deal };
}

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
    return { success: true, emailed: true, method: delivery.method };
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

function generateTempPassword(length = 12) {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%";
  const bytes = randomBytes(length);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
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
