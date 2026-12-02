"use server";

import { revalidatePath } from "next/cache";
import { createClient, requireProfile } from "@/lib/supabase/server";
import {
  fetchSystemSettings,
  resolveDefaultDealStage,
  resolveLeadAssignment,
  validateLicensedAssignment,
} from "@/lib/system-settings";
import { logActivity } from "@/lib/actions/shared";
import type { LeadStatus } from "@/types/database";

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
