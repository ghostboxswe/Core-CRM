"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Handshake,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getStageLabel, type ActivityLog } from "@/types/database";

const ENTITY_LABELS: Record<string, string> = {
  deal: "deal",
  lead: "lead",
  contact: "contact",
  organization: "organization",
  task: "task",
  calendar_event: "event",
  profile: "account",
};

const ENTITY_ICONS: Record<string, typeof Activity> = {
  deal: Handshake,
  lead: UserPlus,
  contact: Users,
  organization: Building2,
  task: CheckSquare,
  calendar_event: Calendar,
  profile: User,
};

function toDateInput(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function entityHref(entry: ActivityLog, isAdmin: boolean) {
  switch (entry.entity_type) {
    case "deal":
      return `/deals/${entry.entity_id}`;
    case "lead":
      return "/leads";
    case "contact":
      return "/contacts";
    case "task":
      return "/tasks";
    case "calendar_event":
      return "/calendar";
    case "organization":
      return "/contacts";
    case "profile":
      return isAdmin ? "/admin" : null;
    default:
      return null;
  }
}

function describe(entry: ActivityLog) {
  const label = ENTITY_LABELS[entry.entity_type] ?? entry.entity_type;
  const stage = entry.details?.stage;
  switch (entry.action) {
    case "created":
      return `created a ${label}`;
    case "updated":
      return typeof stage === "string"
        ? `moved a ${label} to ${getStageLabel(stage as never)}`
        : `updated a ${label}`;
    case "converted":
      return "converted a lead to a deal";
    case "call_logged":
      return "logged a call";
    case "deleted":
      return `deleted a ${label}`;
    case "onboarding_sent":
      return "sent an onboarding link";
    case "onboarding_reset":
      return "reset agent onboarding";
    case "onboarding_completed":
      return "completed onboarding";
    case "temp_password_set":
      return "set a temporary password";
    default:
      return entry.action.replace(/_/g, " ");
  }
}

export function ActivityFeed({
  entries,
  isAdmin,
}: {
  entries: ActivityLog[];
  isAdmin: boolean;
}) {
  const [date, setDate] = useState(() => toDateInput(new Date()));

  const filtered = useMemo(
    () =>
      entries.filter((e) => {
        const d = new Date(e.created_at);
        return toDateInput(d) === date;
      }),
    [entries, date]
  );

  function shiftDays(days: number) {
    const d = new Date(`${date}T12:00:00`);
    d.setDate(d.getDate() + days);
    setDate(toDateInput(d));
  }

  const today = toDateInput(new Date());
  const Icon = Activity;

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => shiftDays(-1)}
          aria-label="Previous day"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Input
          type="date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className="h-9 w-40"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => shiftDays(1)}
          aria-label="Next day"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        {date !== today && (
          <Button variant="ghost" size="sm" onClick={() => setDate(today)}>
            Today
          </Button>
        )}
        <span className="ml-auto text-sm text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {filtered.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">
          No activity recorded for this day.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {filtered.map((entry) => {
            const EntityIcon = ENTITY_ICONS[entry.entity_type] ?? Icon;
            const href = entityHref(entry, isAdmin);
            const time = new Date(entry.created_at).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            });
            const actor = entry.user
              ? `${entry.user.first_name} ${entry.user.last_name}`
              : "Someone";
            const text = `${actor} ${describe(entry)}`;
            const content = (
              <>
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-brand-teal">
                  <EntityIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{text}</span>
                  <span className="text-xs text-muted-foreground/70">
                    {time}
                  </span>
                </span>
              </>
            );
            return (
              <li key={entry.id}>
                {href ? (
                  <Link
                    href={href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                    )}
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-4 py-3">
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
