import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { AdminPanel } from "@/components/admin/admin-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEAL_STAGES, type ActivityLog, type Profile } from "@/types/database";

export type AgentWorkload = {
  deals: number;
  activeDeals: number;
  leads: number;
  openTasks: number;
  closedWon: number;
};

export type AdminStats = {
  deals: number;
  activeDeals: number;
  contacts: number;
  leads: number;
  openTasks: number;
  stageCounts: { value: string; label: string; count: number }[];
};

function buildWorkload(profiles: Profile[]) {
  const workload: Record<string, AgentWorkload> = {};
  for (const member of profiles) {
    workload[member.id] = {
      deals: 0,
      activeDeals: 0,
      leads: 0,
      openTasks: 0,
      closedWon: 0,
    };
  }
  return workload;
}

export default async function AdminPage() {
  const profile = await getCurrentProfile();
  if (profile?.role !== "admin") redirect("/dashboard");

  const supabase = await createClient();
  const weekAgoDate = new Date();
  weekAgoDate.setDate(weekAgoDate.getDate() - 7);
  const weekAgo = weekAgoDate.toISOString();
  const [
    { data: profiles },
    { data: settings },
    { data: activity },
    { data: weekActivity },
    { data: closeActivity },
    { data: deals },
    { count: contactsCount },
    { data: leads },
    { data: tasks },
  ] = await Promise.all([
    supabase.from("profiles").select("*").order("last_name"),
    supabase.from("system_settings").select("*").eq("id", 1).single(),
    supabase
      .from("activity_log")
      .select("*, user:profiles(first_name, last_name, email)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("activity_log")
      .select("user_id, action, entity_type, user:profiles(first_name, last_name)")
      .gte("created_at", weekAgo),
    supabase
      .from("activity_log")
      .select("details, created_at")
      .eq("entity_type", "deal")
      .eq("action", "updated")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("deals").select("id, stage, assigned_agent_id"),
    supabase.from("contacts").select("*", { count: "exact", head: true }),
    supabase.from("leads").select("id, status, assigned_agent_id"),
    supabase.from("tasks").select("id, status, assigned_to"),
  ]);

  const team = profiles ?? [];
  const workload = buildWorkload(team);

  for (const deal of deals ?? []) {
    const entry = workload[deal.assigned_agent_id];
    if (!entry) continue;
    entry.deals++;
    if (deal.stage === "closed_won") entry.closedWon++;
    if (!deal.stage.startsWith("closed")) entry.activeDeals++;
  }

  for (const lead of leads ?? []) {
    const entry = workload[lead.assigned_agent_id];
    if (!entry) continue;
    if (!["converted", "lost"].includes(lead.status)) entry.leads++;
  }

  for (const task of tasks ?? []) {
    const entry = workload[task.assigned_to];
    if (!entry) continue;
    if (task.status !== "done") entry.openTasks++;
  }

  const stageCounts = DEAL_STAGES.map((stage) => ({
    ...stage,
    count: deals?.filter((d) => d.stage === stage.value).length ?? 0,
  }));

  type ScoreRow = {
    calls: number;
    deals: number;
    tasks: number;
    leads: number;
    events: number;
    contacts: number;
    total: number;
  };
  const scoreboard = new Map<string, ScoreRow>();
  for (const a of weekActivity ?? []) {
    const row =
      scoreboard.get(a.user_id) ??
      { calls: 0, deals: 0, tasks: 0, leads: 0, events: 0, contacts: 0, total: 0 };
    row.total++;
    if (a.action === "call_logged") row.calls++;
    else if (a.entity_type === "deal") row.deals++;
    else if (a.entity_type === "task") row.tasks++;
    else if (a.entity_type === "lead") row.leads++;
    else if (a.entity_type === "calendar_event") row.events++;
    else if (a.entity_type === "contact" || a.entity_type === "organization")
      row.contacts++;
    scoreboard.set(a.user_id, row);
  }
  const scoreboardRows = team
    .map((m) => ({
      member: m,
      row: scoreboard.get(m.id) ?? {
        calls: 0,
        deals: 0,
        tasks: 0,
        leads: 0,
        events: 0,
        contacts: 0,
        total: 0,
      },
    }))
    .sort((a, b) => b.row.total - a.row.total);

  const closeReasons = { closed_won: new Map<string, number>(), closed_lost: new Map<string, number>() };
  let wins = 0;
  let losses = 0;
  for (const a of closeActivity ?? []) {
    const stage = a.details?.stage as string | undefined;
    if (stage !== "closed_won" && stage !== "closed_lost") continue;
    if (stage === "closed_won") wins++;
    else losses++;
    const reason =
      typeof a.details?.close_reason === "string" && a.details.close_reason
        ? a.details.close_reason
        : "Not recorded";
    const map = closeReasons[stage];
    map.set(reason, (map.get(reason) ?? 0) + 1);
  }
  const sortedReasons = (map: Map<string, number>) =>
    [...map.entries()].sort((a, b) => b[1] - a[1]);

  const stats: AdminStats = {
    deals: deals?.length ?? 0,
    activeDeals:
      deals?.filter((d) => !d.stage.startsWith("closed")).length ?? 0,
    contacts: contactsCount ?? 0,
    leads:
      leads?.filter((l) => !["converted", "lost"].includes(l.status)).length ??
      0,
    openTasks: tasks?.filter((t) => t.status !== "done").length ?? 0,
    stageCounts,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">
          Organization overview, team management, and system controls
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Team Scoreboard — Last 7 Days</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="pb-2 pr-4 font-medium">Agent</th>
                  <th className="pb-2 pr-4 text-right font-medium">Calls</th>
                  <th className="pb-2 pr-4 text-right font-medium">Deals</th>
                  <th className="pb-2 pr-4 text-right font-medium">Tasks</th>
                  <th className="pb-2 pr-4 text-right font-medium">Leads</th>
                  <th className="pb-2 pr-4 text-right font-medium">Events</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {scoreboardRows.map(({ member, row }) => (
                  <tr
                    key={member.id}
                    className="border-b border-border/50 last:border-0"
                  >
                    <td className="py-2 pr-4 font-medium">
                      {member.first_name} {member.last_name}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {row.calls}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {row.deals}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {row.tasks}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {row.leads}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {row.events}
                    </td>
                    <td className="py-2 text-right font-semibold tabular-nums">
                      {row.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      {(wins > 0 || losses > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>
              Win/Loss Report — {wins} won, {losses} lost (
              {wins + losses > 0
                ? Math.round((wins / (wins + losses)) * 100)
                : 0}
              % win rate)
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            {(
              [
                ["closed_won", "Won", "text-emerald-300"],
                ["closed_lost", "Lost", "text-red-300"],
              ] as const
            ).map(([key, label, color]) => (
              <div key={key}>
                <p className={`mb-2 text-sm font-semibold ${color}`}>{label}</p>
                {sortedReasons(closeReasons[key]).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No recorded reasons yet.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {sortedReasons(closeReasons[key]).map(([reason, count]) => (
                      <li
                        key={reason}
                        className="flex items-center justify-between text-sm"
                      >
                        <span>{reason}</span>
                        <span className="font-semibold tabular-nums">
                          {count}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      <AdminPanel
        profiles={team}
        settings={settings}
        stats={stats}
        workload={workload}
        activity={(activity ?? []) as ActivityLog[]}
      />
    </div>
  );
}
