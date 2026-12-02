import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { DEAL_STAGES, getStageColor } from "@/types/database";
import { formatDate } from "@/lib/utils";
import {
  Handshake,
  CheckSquare,
  Calendar,
  UserPlus,
  ArrowRight,
} from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  let dealsQuery = supabase.from("deals").select("stage");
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Pipeline overview and today&apos;s priorities
          </p>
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Deals
            </CardTitle>
            <Handshake className="h-4 w-4 text-brand-teal" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {deals?.filter((d) => !d.stage.startsWith("closed")).length ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Open Tasks
            </CardTitle>
            <CheckSquare className="h-4 w-4 text-brand-teal-muted" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{openTasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Upcoming Demos
            </CardTitle>
            <Calendar className="h-4 w-4 text-brand-teal" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{upcomingDemos}</p>
            {upcomingDemos === 0 && (
              <p className="mt-1 text-xs text-muted-foreground">No upcoming demos</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Leads
            </CardTitle>
            <UserPlus className="h-4 w-4 text-brand-teal-muted" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{leadCount ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pipeline by Stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stageCounts.map((stage) => (
              <div
                key={stage.value}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <Badge className={getStageColor(stage.value)}>
                    {stage.label}
                  </Badge>
                </div>
                <span className="text-lg font-semibold">{stage.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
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
