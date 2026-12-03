import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { ActivityFeed } from "@/components/activity/activity-feed";
import type { ActivityLog } from "@/types/database";

export default async function ActivityPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  const { data } = await supabase
    .from("activity_log")
    .select("*, user:profiles(first_name, last_name)")
    .order("created_at", { ascending: false })
    .limit(500);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Activity Log</h1>
        <p className="text-sm text-muted-foreground">
          {isAdmin
            ? "Everything your team has done, day by day"
            : "Your recent CRM activity, day by day"}
        </p>
      </div>
      <ActivityFeed entries={(data ?? []) as ActivityLog[]} isAdmin={isAdmin} />
    </div>
  );
}
