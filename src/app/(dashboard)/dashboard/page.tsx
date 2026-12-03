import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { DEAL_STAGES, getStageColor } from "@/types/database";
import { formatDate } from "@/lib/utils";
import { DailyNoteCard } from "@/components/dashboard/daily-note-card";
import {
  Handshake,
  CheckSquare,
  Calendar,
  UserPlus,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  let dealsQuery = supabase
    .from("deals")
    .select(
      "id, stage, next_step_due, last_contacted, updated_at, organization:organizations(name)"
    );
  let tasksQuery = supabase
    .from("tasks")
    .select("*, assignee:profiles!tasks_assigned_to_fkey(first_name, last_name)")
    .neq("status", "done")
    .order("due_date", { ascending: true })
    .limit(5);
  let eventsQuery = supabase
    .from("calendar_events")
    .select("*, deal:deals(organization:organizations(name))")
    .gte("start_at", new Date().toISOString())
    .order("start_at", { ascending: true })
    .limit(5);
  let leadsQuery = supabase
    .from("leads")
    .select("*", { count: "exact", head: true })
    .in("status", ["new", "contacted", "qualified"]);

  if (!isAdmin && profile) {
    dealsQuery = dealsQuery.eq("assigned_agent_id", profile.id);
    tasksQuery = tasksQuery.eq("assigned_to", profile.id);
    eventsQuery = eventsQuery.eq("agent_id", profile.id);
    leadsQuery = leadsQuery.eq("assigned_agent_id", profile.id);
  }

  const [
    { data: deals },
    { data: tasks },
    { data: events },
    { count: leadCount },
  ] = await Promise.all([dealsQuery, tasksQuery, eventsQuery, leadsQuery]);

  const stageCounts = DEAL_STAGES.map((stage) => ({
    ...stage,
    count: deals?.filter((d) => d.stage === stage.value).length ?? 0,
  }));

  const openTasks = tasks?.length ?? 0;
  const upcomingDemos =
    events?.filter((e) =>
      e.title.toLowerCase().includes("demo")
    ).length ?? 0;

  const firstName = profile?.first_name || "there";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const totalDeals = deals?.length ?? 0;

  const todayStr = new Date().toISOString().slice(0, 10);
  const openDeals =
    deals?.filter((d) => !d.stage.startsWith("closed")) ?? [];
  const overdueDeals = openDeals.filter(
    (d) => d.next_step_due && d.next_step_due < todayStr
  );
  const overdueIds = new Set(overdueDeals.map((d) => d.id));
  const staleDeals = openDeals.filter((d) => {
    if (overdueIds.has(d.id)) return false;
    const ref = d.last_contacted ?? d.updated_at?.slice(0, 10);
    if (!ref) return false;
    const days = Math.floor(
      (Date.parse(todayStr) - Date.parse(ref)) / 86_400_000
    );
    return days >= 7;
  });
  const attentionDeals = [...overdueDeals, ...staleDeals];

  function daysSince(dateStr: string) {
    return Math.max(
      0,
      Math.floor(
        (Date.parse(todayStr) - Date.parse(dateStr)) / 86_400_000
      )
    );
  }

  const stats = [
    {
      label: "Active Deals",
      value: deals?.filter((d) => !d.stage.startsWith("closed")).length ?? 0,
      icon: Handshake,
      href: "/deals",
    },
    {
      label: "Open Tasks",
      value: openTasks,
      icon: CheckSquare,
      href: "/tasks",
    },
    {
      label: "Upcoming Demos",
      value: upcomingDemos,
      icon: Calendar,
      href: "/calendar",
    },
    {
      label: "Active Leads",
      value: leadCount ?? 0,
      icon: UserPlus,
      href: "/leads",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">
            {greeting}, {firstName}
          </h1>
          <p className="page-subtitle">{today}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/deals/new" className={cn(buttonVariants(), "h-11")}>
            New Deal
          </Link>
          <Link href="/leads/new" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
            New Lead
          </Link>
          <Link
            href="/contacts/new"
            className={cn(buttonVariants({ variant: "outline" }), "h-11")}
          >
            New Contact
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="group">
            <Card className="h-full transition-all group-hover:border-brand-teal/50 group-hover:shadow-lg group-hover:shadow-brand-teal/5">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal/10 text-brand-teal transition-colors group-hover:bg-brand-teal/20">
                  <stat.icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold tabular-nums">{stat.value}</p>
                {stat.label === "Upcoming Demos" && stat.value === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No upcoming demos
                  </p>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {attentionDeals.length > 0 && (
        <Card className="border-amber-800/60 bg-amber-950/20">
          <CardHeader className="flex flex-row items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-400" />
            <CardTitle className="text-base text-amber-200">
              Needs Attention ({attentionDeals.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2">
              {attentionDeals.map((d) => {
                const overdue = overdueIds.has(d.id);
                const ref = overdue
                  ? d.next_step_due!
                  : (d.last_contacted ?? d.updated_at!.slice(0, 10));
                return (
                  <li key={d.id}>
                    <Link
                      href={`/deals/${d.id}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-amber-900/50 bg-card/60 px-3 py-2 transition-colors hover:border-amber-600/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {(d.organization as { name?: string } | null)?.name ??
                            "Deal"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {overdue
                            ? `Follow-up overdue by ${daysSince(d.next_step_due!)}d`
                            : `No contact in ${daysSince(ref)}d`}
                        </p>
                      </div>
                      <Badge className={getStageColor(d.stage)}>
                        {d.stage.replace(/_/g, " ")}
                      </Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pipeline by Stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stageCounts.map((stage) => {
              const pct = totalDeals
                ? Math.round((stage.count / totalDeals) * 100)
                : 0;
              return (
                <div
                  key={stage.value}
                  className="rounded-lg border border-border px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge className={getStageColor(stage.value)}>
                      {stage.label}
                    </Badge>
                    <span className="text-sm font-semibold tabular-nums">
                      {stage.count}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-brand-teal transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <DailyNoteCard />
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Tasks Due Soon</CardTitle>
              <Link
                href="/tasks"
                className="flex items-center gap-1 text-sm text-brand-teal hover:underline"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {!tasks?.length ? (
                <p className="text-sm text-muted-foreground">No open tasks</p>
              ) : (
                <ul className="space-y-3">
                  {tasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{task.description}</p>
                        <p className="text-xs text-muted-foreground">
                          Due {formatDate(task.due_date)}
                        </p>
                      </div>
                      <Badge variant="outline">{task.priority}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Upcoming Events</CardTitle>
              <Link
                href="/calendar"
                className="flex items-center gap-1 text-sm text-brand-teal hover:underline"
              >
                Calendar <ArrowRight className="h-3 w-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {!events?.length ? (
                <p className="text-sm text-muted-foreground">No upcoming events</p>
              ) : (
                <ul className="space-y-3">
                  {events.map((event) => (
                    <li
                      key={event.id}
                      className="rounded-lg border border-border p-3"
                    >
                      <p className="text-sm font-medium">{event.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(event.start_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
