import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LeadActions } from "@/components/leads/lead-form";
import { cn } from "@/lib/utils";
import { LEAD_STATUSES } from "@/types/database";
import { Plus } from "lucide-react";

export default async function LeadsPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  let query = supabase
    .from("leads")
    .select("*, assigned_agent:profiles!leads_assigned_agent_id_fkey(first_name, last_name)")
    .order("created_at", { ascending: false });

  if (!isAdmin && profile) {
    query = query.eq("assigned_agent_id", profile.id);
  }

  const { data: leads } = await query;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Leads</h1>
          <p className="text-sm text-muted-foreground">
            Track and convert new opportunities
          </p>
        </div>
        <Link href="/leads/new" className={cn(buttonVariants(), "h-11 gap-2")}>
          <Plus className="h-4 w-4" />
          New Lead / Prospect
        </Link>
      </div>

      <div className="space-y-3">
        {!leads?.length ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
              <p className="text-sm text-muted-foreground">No leads yet</p>
              <Link href="/leads/new" className={cn(buttonVariants(), "h-11 gap-2")}>
                <Plus className="h-4 w-4" />
                Add your first lead
              </Link>
            </CardContent>
          </Card>
        ) : (
          leads.map((lead) => (
            <Card key={lead.id}>
              <CardContent className="p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-foreground">{lead.name}</p>
                      <Badge variant="outline">
                        {LEAD_STATUSES.find((s) => s.value === lead.status)?.label}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {lead.organization_name}
                      {lead.state ? ` · ${lead.state}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground/70">
                      {lead.assigned_agent?.first_name} {lead.assigned_agent?.last_name}
                      {lead.source ? ` · ${lead.source}` : ""}
                    </p>
                  </div>
                  <LeadActions lead={lead} />
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
