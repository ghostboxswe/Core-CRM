"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createDealNote(dealId: string, body: string) {
  const trimmed = body.trim();
  if (!trimmed) return { error: "Note cannot be empty" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("deal_notes").insert({
    deal_id: dealId,
    author_id: user.id,
    body: trimmed,
  });
  if (error) return { error: error.message };

  revalidatePath(`/deals/${dealId}`);
  return { success: true };
}

export async function updateDealNote(noteId: string, dealId: string, body: string) {
  const trimmed = body.trim();
  if (!trimmed) return { error: "Note cannot be empty" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("deal_notes")
    .update({ body: trimmed, updated_at: new Date().toISOString() })
    .eq("id", noteId);
  if (error) return { error: error.message };

  revalidatePath(`/deals/${dealId}`);
  return { success: true };
}

export async function deleteDealNote(noteId: string, dealId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("deal_notes").delete().eq("id", noteId);
  if (error) return { error: error.message };

  revalidatePath(`/deals/${dealId}`);
  return { success: true };
}

export async function createEventNote(eventId: string, body: string) {
  const trimmed = body.trim();
  if (!trimmed) return { error: "Note cannot be empty" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("event_notes").insert({
    event_id: eventId,
    author_id: user.id,
    body: trimmed,
  });
  if (error) return { error: error.message };

  revalidatePath("/meetings");
  revalidatePath("/calendar");
  return { success: true };
}

export async function deleteEventNote(noteId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("event_notes")
    .delete()
    .eq("id", noteId);
  if (error) return { error: error.message };

  revalidatePath("/meetings");
  revalidatePath("/calendar");
  return { success: true };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function getDailyNote(date: string) {
  if (!DATE_RE.test(date)) return { error: "Invalid date" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase
    .from("daily_notes")
    .select("body, updated_at")
    .eq("user_id", user.id)
    .eq("note_date", date)
    .maybeSingle();
  if (error) return { error: error.message };
  return { data: data ?? null };
}

export async function saveDailyNote(date: string, body: string) {
  if (!DATE_RE.test(date)) return { error: "Invalid date" };
  if (body.length > 10000) return { error: "Note is too long" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("daily_notes").upsert(
    {
      user_id: user.id,
      note_date: date,
      body: body.trim(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,note_date" }
  );
  if (error) return { error: error.message };
  return { success: true };
}
