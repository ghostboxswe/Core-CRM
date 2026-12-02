import { createClient } from "@/lib/supabase/server";
import type { DealStage, SystemSettings } from "@/types/database";

export async function fetchSystemSettings(): Promise<SystemSettings | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("system_settings")
    .select("*")
    .eq("id", 1)
    .single();
  return data as SystemSettings | null;
}

export async function validateLicensedAssignment(agentId: string) {
  const settings = await fetchSystemSettings();
  if (!settings?.require_licensed_agents) return null;

  const supabase = await createClient();
  const { data: agent } = await supabase
    .from("profiles")
    .select("licensed, status")
    .eq("id", agentId)
    .single();

  if (!agent || agent.status !== "active" || !agent.licensed) {
    return { error: "Selected agent must be active and licensed" };
  }

  return null;
}

export function resolveDefaultDealStage(settings: SystemSettings | null): DealStage {
  return settings?.default_deal_stage ?? "prospect";
}

export function resolveLeadAssignment(
  settings: SystemSettings | null,
  requestedAgentId: string
) {
  if (settings?.auto_assign_new_leads && settings.default_lead_agent_id) {
    return settings.default_lead_agent_id;
  }
  return requestedAgentId;
}
