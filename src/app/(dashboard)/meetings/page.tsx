import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { MeetingsView } from "@/components/meetings/meetings-view";
import type { EventNote } from "@/types/database";

export default async function MeetingsPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 7);

  const { data: events } = await supabase
    .from("calendar_events")
    .select(
      "id, title, start_at, end_at, agent_id, deal_id, is_team_event, series_id, notes, deal:deals(organization:organizations(name))"
    )
    .gte("start_at", monday.toISOString())
    .lt("start_at", sunday.toISOString())
    .order("start_at", { ascending: true });

  const eventIds = (events ?? []).map((e) => e.id);
  const { data: notes } = eventIds.length
    ? await supabase
        .from("event_notes")
        .select("*, author:profiles(first_name, last_name)")
        .in("event_id", eventIds)
        .order("created_at", { ascending: true })
    : { data: [] };

  const { data: agents } = await supabase
    .from("profiles")
    .select("id, first_name, last_name")
    .eq("status", "active");

  const agentNames = new Map(
    (agents ?? []).map((a) => [
      a.id,
      `${a.first_name} ${a.last_name}`.trim(),
    ])
  );

  const notesByEvent = new Map<string, EventNote[]>();
  for (const n of (notes ?? []) as EventNote[]) {
    const list = notesByEvent.get(n.event_id) ?? [];
    list.push(n);
    notesByEvent.set(n.event_id, list);
  }

  const viewEvents = (events ?? []).map((e) => ({
    id: e.id,
    title: e.title,
    start_at: e.start_at,
    end_at: e.end_at,
    agent_id: e.agent_id,
    agent_name: agentNames.get(e.agent_id) ?? "Unknown",
    deal_id: e.deal_id,
    is_team_event: e.is_team_event ?? false,
    series_id: e.series_id ?? null,
    event_notes_text: e.notes ?? null,
    deal_name:
      (e.deal as { organization?: { name?: string } } | null)
        ?.organization?.name ?? null,
    notes: notesByEvent.get(e.id) ?? [],
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Meetings</h1>
        <p className="text-sm text-muted-foreground">
          This week&apos;s meetings, agendas, and recaps
        </p>
      </div>
      {profile && (
        <MeetingsView
          events={viewEvents}
          currentUserId={profile.id}
          isAdmin={isAdmin}
        />
      )}
    </div>
  );
}
