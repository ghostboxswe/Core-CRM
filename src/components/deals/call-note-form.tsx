"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { logDealCall } from "@/lib/actions/deals";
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

const OUTCOMES = [
  "Connected",
  "Meeting scheduled",
  "Voicemail",
  "No answer",
  "Wrong number",
] as const;

export function CallNoteForm({
  dealId,
  onSuccess,
}: {
  dealId: string;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<string>(OUTCOMES[0]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const result = await logDealCall(dealId, {
      outcome,
      note: String(fd.get("note") || "").trim(),
      timestampLabel: new Date().toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
      next_step: String(fd.get("next_step") || "") || undefined,
      next_step_due: String(fd.get("next_step_due") || "") || undefined,
    });

    if (result.error) toast.error(result.error);
    else {
      toast.success("Call logged");
      (e.target as HTMLFormElement).reset();
      setOutcome(OUTCOMES[0]);
      onSuccess?.();
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="space-y-2">
        <Label>Outcome</Label>
        <Select value={outcome} onValueChange={(v) => v && setOutcome(v)}>
          <SelectTrigger className="w-full">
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
      <div className="space-y-2">
        <Label htmlFor="call-note">Call notes</Label>
        <Textarea
          id="call-note"
          name="note"
          required
          rows={4}
          placeholder="What was discussed? Next actions?"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="call-next-step">Next step (optional)</Label>
          <Input
            id="call-next-step"
            name="next_step"
            placeholder="Send proposal"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="call-next-due">Due date (optional)</Label>
          <Input id="call-next-due" name="next_step_due" type="date" />
        </div>
      </div>
      <Button type="submit" disabled={loading} className="h-11 w-full">
        {loading ? "Saving..." : "Save call note"}
      </Button>
    </form>
  );
}
