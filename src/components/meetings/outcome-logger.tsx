"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck } from "lucide-react";
import { logMeetingOutcome } from "@/lib/actions/calendar";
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

const OUTCOMES = [
  "Completed",
  "Follow-up needed",
  "Rescheduled",
  "No-show",
  "Cancelled",
] as const;

export function OutcomeLogger({
  eventId,
  hasDeal,
}: {
  eventId: string;
  hasDeal: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<string>(OUTCOMES[0]);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const result = await logMeetingOutcome(
      eventId,
      outcome,
      String(fd.get("note") || "").trim() || undefined
    );
    if (result.error) toast.error(result.error);
    else {
      toast.success("Outcome logged");
      setOpen(false);
      router.refresh();
    }
    setLoading(false);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground transition-colors hover:border-brand-teal/50 hover:text-brand-teal"
      >
        <ClipboardCheck className="h-3.5 w-3.5" />
        Log outcome
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2 space-y-2 rounded-lg border border-border bg-muted/30 p-3"
    >
      <div className="space-y-1.5">
        <Label className="text-xs">Outcome</Label>
        <Select value={outcome} onValueChange={(v) => v && setOutcome(v)}>
          <SelectTrigger className="h-9 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OUTCOMES.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`outcome-note-${eventId}`} className="text-xs">
          Note (optional){hasDeal ? " — also added to the deal" : ""}
        </Label>
        <Input
          id={`outcome-note-${eventId}`}
          name="note"
          placeholder="What happened?"
          className="h-9"
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? "Saving..." : "Save"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
