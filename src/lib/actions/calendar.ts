"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/actions/shared";

export type Recurrence = "none" | "weekly" | "biweekly" | "monthly";

const RECURRENCE: Record<
  Exclude<Recurrence, "none">,
  { count: number; days: number }
> = {
  weekly: { count: 12, days: 7 },
  biweekly: { count: 8, days: 14 },
  monthly: { count: 6, days: 30 },
};

export async function createCalendarEvent(data: {
  title: string;
  start_at: string;
  end_at: string;
  agent_id: string;
  deal_id?: string;
  notes?: string;
  is_team_event?: boolean;
  recurrence?: Recurrence;
}) {
  const supabase = await createClient();
  const recurrence = data.recurrence ?? "none";

  const base = {
    title: data.title,
    agent_id: data.agent_id,
    deal_id: data.deal_id ?? null,
    notes: data.notes ?? null,
    is_team_event: data.is_team_event ?? false,
  };

  const rows = [];
  if (recurrence === "none") {
    rows.push({ ...base, start_at: data.start_at, end_at: data.end_at });
  } else {
    const { count, days } = RECURRENCE[recurrence];
    const seriesId = crypto.randomUUID();
    const start = new Date(data.start_at);
    const end = new Date(data.end_at);
    const duration = end.getTime() - start.getTime();
    for (let i = 0; i < count; i++) {
      const occStart = new Date(start.getTime() + i * days * 86_400_000);
      rows.push({
        ...base,
        series_id: seriesId,
        start_at: occStart.toISOString(),
        end_at: new Date(occStart.getTime() + duration).toISOString(),
      });
    }
  }

  const { data: events, error } = await supabase
    .from("calendar_events")
    .insert(rows)
    .select("id");
  if (error) return { error: error.message };

  await logActivity("calendar_event", events?.[0]?.id ?? "", "created", {
    count: rows.length,
    recurrence,
    team: base.is_team_event,
  });
  revalidatePath("/calendar");
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  return { data: events };
}

export async function logMeetingOutcome(
  eventId: string,
  outcome: string,
  note?: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: event, error: eventError } = await supabase
    .from("calendar_events")
    .select("id, title, deal_id")
    .eq("id", eventId)
    .single();
  if (eventError || !event) return { error: "Event not found" };

  const body = `Meeting outcome (${event.title}): ${outcome}${note ? `\n${note}` : ""}`;

  const { error: noteError } = await supabase.from("event_notes").insert({
    event_id: eventId,
    author_id: user.id,
    body,
  });
  if (noteError) return { error: noteError.message };

  if (event.deal_id) {
    const { error: dealNoteError } = await supabase.from("deal_notes").insert({
      deal_id: event.deal_id,
      author_id: user.id,
      body,
    });
    if (dealNoteError) return { error: dealNoteError.message };

    await supabase
      .from("deals")
      .update({ last_contacted: new Date().toISOString().slice(0, 10) })
      .eq("id", event.deal_id);
    revalidatePath(`/deals/${event.deal_id}`);
  }

  revalidatePath("/meetings");
  revalidatePath("/calendar");
  return { success: true };
}

export async function updateCalendarEvent(
  id: string,
  data: {
    title?: string;
    start_at?: string;
    end_at?: string;
    notes?: string | null;
    is_team_event?: boolean;
  }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("calendar_events")
    .update(data)
    .eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/calendar");
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateCalendarSeries(
  seriesId: string,
  data: {
    title?: string;
    notes?: string | null;
    is_team_event?: boolean;
    start_at?: string;
    end_at?: string;
  }
) {
  const supabase = await createClient();
  const { data: events, error: fetchError } = await supabase
    .from("calendar_events")
    .select("id, start_at, end_at")
    .eq("series_id", seriesId)
    .order("start_at", { ascending: true });
  if (fetchError) return { error: fetchError.message };
  if (!events?.length) return { error: "Series not found" };

  const shared = {
    ...(data.title !== undefined ? { title: data.title } : {}),
    ...(data.notes !== undefined ? { notes: data.notes } : {}),
    ...(data.is_team_event !== undefined
      ? { is_team_event: data.is_team_event }
      : {}),
  };

  const first = events[0];
  const shift =
    data.start_at && data.end_at
      ? {
          delta:
            new Date(data.start_at).getTime() -
            new Date(first.start_at).getTime(),
          newDuration:
            new Date(data.end_at).getTime() -
            new Date(data.start_at).getTime(),
        }
      : null;

  const results = await Promise.all(
    events.map((e) => {
      const update: Record<string, unknown> = { ...shared };
      if (shift) {
        const occStart = new Date(e.start_at).getTime() + shift.delta;
        update.start_at = new Date(occStart).toISOString();
        update.end_at = new Date(occStart + shift.newDuration).toISOString();
      }
      return supabase.from("calendar_events").update(update).eq("id", e.id);
    })
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return { error: failed.error.message };

  revalidatePath("/calendar");
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteCalendarSeries(seriesId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("series_id", seriesId);
  if (error) return { error: error.message };
  revalidatePath("/calendar");
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteCalendarEvent(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/calendar");
  revalidatePath("/meetings");
  revalidatePath("/dashboard");
  return { success: true };
}
