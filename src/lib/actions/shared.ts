import { randomBytes } from "node:crypto";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { fetchSystemSettings } from "@/lib/system-settings";

export async function logActivity(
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

export function generateTempPassword(length = 12) {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%";
  const bytes = randomBytes(length);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
