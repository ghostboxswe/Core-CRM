"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createCalendarEvent,
  type Recurrence,
} from "@/lib/actions/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

type Agent = { id: string; first_name: string; last_name: string };

function toDateInput(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toTimeInput(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function EventForm({
  agents,
  defaultAgentId,
  initialStart,
}: {
  agents: Agent[];
  defaultAgentId?: string;
  initialStart: Date;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [agentId, setAgentId] = useState(defaultAgentId ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence>("none");
  const [isTeamEvent, setIsTeamEvent] = useState(false);

  const start = new Date(initialStart);
  if (start.getHours() === 0 && start.getMinutes() === 0) {
    start.setHours(9, 0, 0, 0);
  }
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const defaultStartDate = toDateInput(start);
  const defaultStartTime = toTimeInput(start);
  const defaultEndDate = toDateInput(end);
  const defaultEndTime = toTimeInput(end);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const startDate = String(fd.get("start_date"));
    const startTime = String(fd.get("start_time") || "09:00");
    const endDate = String(fd.get("end_date") || startDate);
    const endTime = String(fd.get("end_time") || "10:00");

    const result = await createCalendarEvent({
      title: String(fd.get("title")),
      start_at: new Date(`${startDate}T${startTime}`).toISOString(),
      end_at: new Date(`${endDate}T${endTime}`).toISOString(),
      agent_id: agentId,
      notes: String(fd.get("notes") || "") || undefined,
      recurrence,
      is_team_event: isTeamEvent,
    });

    if (result.error) toast.error(result.error);
    else {
      toast.success("Event created");
      router.refresh();
      (e.target as HTMLFormElement).reset();
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Event Title</Label>
        <Input id="title" name="title" required placeholder="Demo with client" className="h-11" />
      </div>
      <div className="space-y-2">
        <Label>Agent</Label>
        <Select value={agentId} onValueChange={(v) => v && setAgentId(v)}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select agent" />
          </SelectTrigger>
          <SelectContent>
            {agents.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.first_name} {a.last_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="start_date">Start Date</Label>
          <Input id="start_date" name="start_date" type="date" required defaultValue={defaultStartDate} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="start_time">Start Time</Label>
          <Input id="start_time" name="start_time" type="time" defaultValue={defaultStartTime} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end_date">End Date</Label>
          <Input id="end_date" name="end_date" type="date" defaultValue={defaultEndDate} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end_time">End Time</Label>
          <Input id="end_time" name="end_time" type="time" defaultValue={defaultEndTime} className="h-11" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Repeat</Label>
          <Select
            value={recurrence}
            onValueChange={(v) => v && setRecurrence(v as Recurrence)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Does not repeat</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="biweekly">Every 2 weeks</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end pb-1">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isTeamEvent}
              onChange={(e) => setIsTeamEvent(e.target.checked)}
              className="h-4 w-4 accent-brand-teal"
            />
            Team event (visible to everyone)
          </label>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" rows={2} />
      </div>
      <Button type="submit" disabled={loading} className="h-11">
        {loading ? "Saving..." : "Add Event"}
      </Button>
    </form>
  );
}
