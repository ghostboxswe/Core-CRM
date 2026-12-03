"use client";

import { useState } from "react";
import { bookDemo } from "@/lib/actions/booking";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

type Agent = { id: string; first_name: string; last_name: string };

const DURATIONS = [30, 45, 60];

function toDateInput(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function BookForm({ agents }: { agents: Agent[] }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [today] = useState(() => toDateInput(new Date()));
  const [maxDate] = useState(() =>
    toDateInput(new Date(Date.now() + 14 * 86_400_000))
  );
  const [agentId, setAgentId] = useState(agents[0]?.id ?? "");
  const [duration, setDuration] = useState(30);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const date = String(fd.get("date"));
    const time = String(fd.get("time"));
    const result = await bookDemo({
      name: String(fd.get("name") || ""),
      email: String(fd.get("email") || ""),
      company: String(fd.get("company") || "") || undefined,
      phone: String(fd.get("phone") || "") || undefined,
      agent_id: agentId,
      start_at: new Date(`${date}T${time}`).toISOString(),
      duration_minutes: duration,
    });

    if (result.error) toast.error(result.error);
    else setDone(true);
    setLoading(false);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-800/50 bg-emerald-950/30 p-6 text-center">
        <p className="text-lg font-semibold text-emerald-300">
          You&apos;re booked!
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Check your email for a confirmation. We look forward to speaking
          with you.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" name="name" required className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input id="company" name="company" className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" type="tel" className="h-11" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Team member</Label>
          <Select value={agentId} onValueChange={(v) => v && setAgentId(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select" />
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
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            name="date"
            type="date"
            required
            min={today}
            max={maxDate}
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="time">Time</Label>
          <Input id="time" name="time" type="time" required className="h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Duration</Label>
        <Select
          value={String(duration)}
          onValueChange={(v) => v && setDuration(Number(v))}
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DURATIONS.map((d) => (
              <SelectItem key={d} value={String(d)}>
                {d} minutes
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={loading || !agentId} className="h-11 w-full">
        {loading ? "Booking..." : "Book my demo"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Times are in your local timezone.
      </p>
    </form>
  );
}
