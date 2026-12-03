"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Phone } from "lucide-react";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { toast } from "sonner";

const OUTCOMES = [
  "Connected",
  "Meeting scheduled",
  "Voicemail",
  "No answer",
  "Wrong number",
] as const;

export function LogCallButton({ dealId }: { dealId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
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
      setOpen(false);
      (e.target as HTMLFormElement).reset();
      setOutcome(OUTCOMES[0]);
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button className="h-11 gap-2">
            <Phone className="h-4 w-4" />
            Log Call
          </Button>
        }
      />
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90vh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-2xl pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="pb-0">
          <SheetTitle>Log a call</SheetTitle>
          <SheetDescription>
            Notes are added to the deal and update the last-contacted date.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4 pt-2">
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
            <Label htmlFor="note">Call notes</Label>
            <Textarea
              id="note"
              name="note"
              required
              rows={4}
              placeholder="What was discussed? Next actions?"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="next_step">Next step (optional)</Label>
              <Input id="next_step" name="next_step" placeholder="Send proposal" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="next_step_due">Due date (optional)</Label>
              <Input id="next_step_due" name="next_step_due" type="date" />
            </div>
          </div>
          <SheetFooter className="flex-row gap-2 p-0">
            <Button type="submit" disabled={loading} className="h-11 flex-1">
              {loading ? "Saving..." : "Save call note"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
