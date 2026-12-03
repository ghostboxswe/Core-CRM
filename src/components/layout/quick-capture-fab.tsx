"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  ChevronLeft,
  Handshake,
  Phone,
  Plus,
  UserPlus,
} from "lucide-react";
import { createTask } from "@/lib/actions/tasks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CallNoteForm } from "@/components/deals/call-note-form";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "sonner";

type RecentDeal = { id: string; name: string };

type Mode = "menu" | "task" | "call" | "call-form";

const ACTIONS = [
  { mode: "task" as Mode, label: "Add Task", icon: CheckSquare },
  { mode: "call" as Mode, label: "Log Call", icon: Phone },
  { mode: "lead" as Mode, label: "New Lead", icon: UserPlus, href: "/leads/new" },
  { mode: "deal" as Mode, label: "New Deal", icon: Handshake, href: "/deals/new" },
  { mode: "event" as Mode, label: "New Event", icon: Calendar, href: "/calendar" },
];

export function QuickCaptureFab({
  profileId,
  recentDeals,
}: {
  profileId: string;
  recentDeals: RecentDeal[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("menu");
  const [dealId, setDealId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function close() {
    setOpen(false);
    setTimeout(() => {
      setMode("menu");
      setDealId(null);
    }, 200);
  }

  function go(href: string) {
    close();
    router.push(href);
  }

  async function handleTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const result = await createTask({
      description: String(fd.get("description") || ""),
      assigned_to: profileId,
      due_date: String(fd.get("due_date") || "") || undefined,
      priority: "medium",
      status: "open",
    });
    if (result.error) toast.error(result.error);
    else {
      toast.success("Task created");
      close();
      router.refresh();
    }
    setLoading(false);
  }

  const title =
    mode === "task"
      ? "Quick task"
      : mode === "call" || mode === "call-form"
        ? "Log a call"
        : "Quick add";

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Quick add"
        className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-teal text-brand-navy shadow-lg shadow-brand-teal/30 transition-transform hover:scale-105 active:scale-95 lg:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>
      <Sheet open={open} onOpenChange={(v) => (v ? setOpen(true) : close())}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[85vh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-2xl pb-[calc(1rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader className="pb-2">
            {mode !== "menu" && (
              <button
                onClick={() => (mode === "call-form" ? setMode("call") : setMode("menu"))}
                className="mb-1 flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
            )}
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>
              {mode === "menu"
                ? "Add something without leaving this page."
                : mode === "task"
                  ? "Assign it to yourself with a due date."
                  : "Pick a deal, then log the outcome."}
            </SheetDescription>
          </SheetHeader>

          <div className="p-4 pt-2">
            {mode === "menu" && (
              <div className="grid grid-cols-2 gap-3">
                {ACTIONS.map((a) => (
                  <button
                    key={a.label}
                    onClick={() =>
                      a.href ? go(a.href) : setMode(a.mode)
                    }
                    className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card px-3 py-4 text-sm font-medium transition-colors hover:border-brand-teal/50 hover:bg-muted/40"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-teal/10 text-brand-teal">
                      <a.icon className="h-5 w-5" />
                    </span>
                    {a.label}
                  </button>
                ))}
              </div>
            )}

            {mode === "task" && (
              <form onSubmit={handleTask} className="flex flex-col gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quick-task">Task</Label>
                  <Input
                    id="quick-task"
                    name="description"
                    required
                    placeholder="e.g. Send proposal to Acme"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quick-task-due">Due date (optional)</Label>
                  <Input
                    id="quick-task-due"
                    name="due_date"
                    type="date"
                    className="h-11"
                  />
                </div>
                <Button type="submit" disabled={loading} className="h-11 w-full">
                  {loading ? "Saving..." : "Create task"}
                </Button>
              </form>
            )}

            {mode === "call" && (
              <div>
                {recentDeals.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No open deals assigned to you.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {recentDeals.map((d) => (
                      <li key={d.id}>
                        <button
                          onClick={() => {
                            setDealId(d.id);
                            setMode("call-form");
                          }}
                          className="flex w-full items-center justify-between px-1 py-3 text-left text-sm hover:bg-muted/40"
                        >
                          <span className="font-medium">{d.name}</span>
                          <Phone className="h-4 w-4 text-brand-teal" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {mode === "call-form" && dealId && (
              <CallNoteForm dealId={dealId} onSuccess={close} />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
