"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import {
  deleteCalendarEvent,
  deleteCalendarSeries,
  updateCalendarEvent,
  updateCalendarSeries,
} from "@/lib/actions/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

type EventData = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  notes: string | null;
  series_id: string | null;
  is_team_event: boolean;
};

function toDateInput(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toTimeInput(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

type Scope = "event" | "series";

export function EventManage({ event }: { event: EventData }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [scope, setScope] = useState<Scope>("event");
  const [isTeam, setIsTeam] = useState(event.is_team_event);
  const [loading, setLoading] = useState(false);

  const isSeries = !!event.series_id;

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const date = String(fd.get("date"));
    const startTime = String(fd.get("start_time"));
    const endTime = String(fd.get("end_time"));
    const payload = {
      title: String(fd.get("title") || ""),
      notes: String(fd.get("notes") || "") || null,
      is_team_event: isTeam,
      start_at: new Date(`${date}T${startTime}`).toISOString(),
      end_at: new Date(`${date}T${endTime}`).toISOString(),
    };

    const result =
      scope === "series" && isSeries
        ? await updateCalendarSeries(event.series_id!, payload)
        : await updateCalendarEvent(event.id, payload);

    if (result.error) toast.error(result.error);
    else {
      toast.success(
        scope === "series" && isSeries ? "Series updated" : "Event updated"
      );
      setEditOpen(false);
      router.refresh();
    }
    setLoading(false);
  }

  async function handleDelete() {
    setLoading(true);
    const result =
      scope === "series" && isSeries
        ? await deleteCalendarSeries(event.series_id!)
        : await deleteCalendarEvent(event.id);
    if (result.error) toast.error(result.error);
    else {
      toast.success(
        scope === "series" && isSeries
          ? "Series deleted"
          : "Event deleted"
      );
      setDeleteOpen(false);
      router.refresh();
    }
    setLoading(false);
  }

  const start = new Date(event.start_at);
  const end = new Date(event.end_at);

  return (
    <div className="flex items-center gap-1">
      <button
        onClick={() => {
          setScope("event");
          setIsTeam(event.is_team_event);
          setEditOpen(true);
        }}
        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="Edit event"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={() => {
          setScope("event");
          setDeleteOpen(true);
        }}
        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-red-400"
        aria-label="Delete event"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit event</DialogTitle>
            <DialogDescription>
              {isSeries
                ? "Choose whether to change just this occurrence or the whole series."
                : "Update the event details."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {isSeries && (
              <div className="space-y-2">
                <Label>Apply to</Label>
                <Select
                  value={scope}
                  onValueChange={(v) => v && setScope(v as Scope)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="event">This event only</SelectItem>
                    <SelectItem value="series">Entire series</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                name="title"
                required
                defaultValue={event.title}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="edit-date">Date</Label>
                <Input
                  id="edit-date"
                  name="date"
                  type="date"
                  required
                  defaultValue={toDateInput(start)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-start">Start</Label>
                <Input
                  id="edit-start"
                  name="start_time"
                  type="time"
                  required
                  defaultValue={toTimeInput(start)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-end">End</Label>
                <Input
                  id="edit-end"
                  name="end_time"
                  type="time"
                  required
                  defaultValue={toTimeInput(end)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
                name="notes"
                rows={2}
                defaultValue={event.notes ?? ""}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isTeam}
                onChange={(e) => setIsTeam(e.target.checked)}
                className="h-4 w-4 accent-brand-teal"
              />
              Team event (visible to everyone)
            </label>
            <DialogFooter>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete event?</DialogTitle>
            <DialogDescription>
              {isSeries
                ? "This event is part of a recurring series."
                : "This cannot be undone."}
            </DialogDescription>
          </DialogHeader>
          {isSeries && (
            <div className="space-y-2">
              <Label>Delete</Label>
              <Select
                value={scope}
                onValueChange={(v) => v && setScope(v as Scope)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="event">This event only</SelectItem>
                  <SelectItem value="series">Entire series</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={loading}
            >
              {loading ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
