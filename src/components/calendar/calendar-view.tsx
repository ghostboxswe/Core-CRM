"use client";

import { useRouter } from "next/navigation";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { CalendarEvent } from "@/types/database";

export function CalendarView({
  events,
  onDateClick,
}: {
  events: CalendarEvent[];
  onDateClick?: (date: Date) => void;
}) {
  const router = useRouter();

  const fcEvents = events.map((e) => ({
    id: e.id,
    title: e.title,
    start: e.start_at,
    end: e.end_at,
    extendedProps: { dealId: e.deal_id },
  }));

  return (
    <div className="rounded-xl border border-border bg-card p-2 sm:p-4">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "dayGridMonth,timeGridWeek,timeGridDay",
        }}
        events={fcEvents}
        height="auto"
        eventDisplay="block"
        nowIndicator
        dateClick={onDateClick ? (info) => onDateClick(info.date) : undefined}
        eventClick={(info) => {
          const dealId = info.event.extendedProps.dealId as string | null;
          if (dealId) router.push(`/deals/${dealId}`);
        }}
        eventDidMount={(info) => {
          if (info.event.extendedProps.dealId) {
            info.el.style.cursor = "pointer";
          }
        }}
      />
    </div>
  );
}
