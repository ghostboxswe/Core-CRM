import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { AdminPanel } from "@/components/admin/admin-panel";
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
  const [
    { data: profiles },
    { data: settings },
    { data: activity },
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
