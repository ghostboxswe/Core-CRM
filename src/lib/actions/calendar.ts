"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/actions/shared";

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
