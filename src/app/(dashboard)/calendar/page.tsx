import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarView } from "@/components/calendar/calendar-view";
import { EventForm } from "@/components/calendar/event-form";

export default async function CalendarPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  let eventsQuery = supabase
    .from("calendar_events")
    .select("*")
    .order("start_at", { ascending: true });

  if (!isAdmin && profile) {
    eventsQuery = eventsQuery.eq("agent_id", profile.id);
  }

  const [{ data: events }, { data: agents }] = await Promise.all([
    eventsQuery,
    supabase
      .from("profiles")
      .select("id, first_name, last_name")
      .eq("status", "active"),
  ]);

  const upcomingDemos =
    events?.filter(
      (e) =>
        e.title.toLowerCase().includes("demo") &&
        new Date(e.start_at) >= new Date()
    ) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Calendar</h1>
        <p className="text-sm text-muted-foreground">
          Schedule demos, calls, and follow-ups
        </p>
      </div>

      {upcomingDemos.length === 0 && (
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          No upcoming demos scheduled
        </div>
      )}

      <CalendarView events={events ?? []} />

      <Card>
        <CardHeader>
          <CardTitle>Add Event</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm agents={agents ?? []} defaultAgentId={profile?.id} />
        </CardContent>
      </Card>
    </div>
  );
}
