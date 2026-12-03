"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { CalendarView } from "@/components/calendar/calendar-view";
import { EventForm } from "@/components/calendar/event-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CalendarEvent } from "@/types/database";

type Agent = { id: string; first_name: string; last_name: string };

export function CalendarSection({
  events,
  agents,
  defaultAgentId,
}: {
  events: CalendarEvent[];
  agents: Agent[];
  defaultAgentId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState<Date | null>(null);

  function openFor(date: Date | null) {
    setStart(date ?? new Date());
    setOpen(true);
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        <Button onClick={() => openFor(null)} className="h-11 gap-2">
          <Plus className="h-4 w-4" />
          Add Event
        </Button>
      </div>
      <CalendarView events={events} onDateClick={openFor} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Event</DialogTitle>
            <DialogDescription>
              Schedule a demo, call, or follow-up.
            </DialogDescription>
          </DialogHeader>
          {open && start && (
            <EventForm
              key={start.toISOString()}
              agents={agents}
              defaultAgentId={defaultAgentId}
              initialStart={start}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
