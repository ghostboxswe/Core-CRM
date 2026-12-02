"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  fetchSystemSettings,
  resolveDefaultDealStage,
  validateLicensedAssignment,
} from "@/lib/system-settings";
import { logActivity } from "@/lib/actions/shared";
import type { DealContactRole, DealStage } from "@/types/database";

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
