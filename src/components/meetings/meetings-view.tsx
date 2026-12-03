"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EventNotes } from "@/components/meetings/event-notes";
import { OutcomeLogger } from "@/components/meetings/outcome-logger";
import { EventManage } from "@/components/meetings/event-manage";
import type { EventNote } from "@/types/database";

type MeetingEvent = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  agent_id: string;
  agent_name: string;
  deal_id: string | null;
  deal_name: string | null;
  is_team_event: boolean;
  series_id: string | null;
  event_notes_text: string | null;
  notes: EventNote[];
};

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m, d);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (dayKey(date) === dayKey(today)) return "Today";
  if (dayKey(date) === dayKey(tomorrow)) return "Tomorrow";
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function timeRange(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const opts: Intl.DateTimeFormatOptions = {
    hour: "numeric",
    minute: "2-digit",
  };
  return `${s.toLocaleTimeString([], opts)} – ${e.toLocaleTimeString([], opts)}`;
}

export function MeetingsView({
  events,
  currentUserId,
  isAdmin,
}: {
  events: MeetingEvent[];
  currentUserId: string;
  isAdmin: boolean;
}) {
  const byDay = new Map<string, MeetingEvent[]>();
  for (const e of events) {
    const key = dayKey(new Date(e.start_at));
    const list = byDay.get(key) ?? [];
    list.push(e);
    byDay.set(key, list);
  }
  const days = [...byDay.entries()].sort((a, b) => {
    const [ay, am, ad] = a[0].split("-").map(Number);
    const [by, bm, bd] = b[0].split("-").map(Number);
    return new Date(ay, am, ad).getTime() - new Date(by, bm, bd).getTime();
  });

  if (days.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No meetings scheduled this week.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {days.map(([key, dayEvents]) => (
        <div key={key}>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {dayLabel(key)}
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {dayEvents.map((e) => (
              <Card key={e.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {e.title}
                      </CardTitle>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {timeRange(e.start_at, e.end_at)}
                        {isAdmin && ` · ${e.agent_name}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {(e.agent_id === currentUserId || isAdmin) && (
                        <EventManage
                          event={{
                            id: e.id,
                            title: e.title,
                            start_at: e.start_at,
                            end_at: e.end_at,
                            notes: e.event_notes_text,
                            series_id: e.series_id,
                            is_team_event: e.is_team_event,
                          }}
                        />
                      )}
                      {e.is_team_event && (
                        <Badge className="bg-brand-teal/15 text-brand-teal">
                          Team
                        </Badge>
                      )}
                      {e.deal_id && (
                        <Link href={`/deals/${e.deal_id}`}>
                          <Badge variant="outline">
                            {e.deal_name ?? "Deal"}
                          </Badge>
                        </Link>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <OutcomeLogger eventId={e.id} hasDeal={!!e.deal_id} />
                  <EventNotes
                    eventId={e.id}
                    notes={e.notes}
                    currentUserId={currentUserId}
                    isAdmin={isAdmin}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
