import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DealsList } from "@/components/deals/deals-list";
import { DealsKanban } from "@/components/deals/deals-kanban";
import { Plus } from "lucide-react";

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string; stage?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  let query = supabase
    .from("deals")
    .select(
      "*, organization:organizations(*), assigned_agent:profiles!deals_assigned_agent_id_fkey(id, first_name, last_name)"
    )
    .order("updated_at", { ascending: false });

  if (!isAdmin && profile) {
    query = query.eq("assigned_agent_id", profile.id);
  }
  if (params.stage) {
    query = query.eq("stage", params.stage);
  }

  const { data: deals } = await query;
  const filtered = params.q
    ? deals?.filter(
        (d) =>
          d.organization?.name
            ?.toLowerCase()
            .includes(params.q!.toLowerCase()) ||
          d.organization?.state
            ?.toLowerCase()
            .includes(params.q!.toLowerCase())
      )
    : deals;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Deals</h1>
          <p className="text-sm text-muted-foreground">
            Manage your sales pipeline
          </p>
        </div>
        <Link href="/deals/new" className={cn(buttonVariants(), "h-11 gap-2")}>
          <Plus className="h-4 w-4" />
          New Deal
        </Link>
      </div>

      <Tabs defaultValue={params.view === "kanban" ? "kanban" : "list"}>
        <TabsList>
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="kanban">Pipeline</TabsTrigger>
        </TabsList>
        <TabsContent value="list" className="mt-4">
          <DealsList deals={filtered ?? []} />
        </TabsContent>
        <TabsContent value="kanban" className="mt-4">
          <DealsKanban deals={filtered ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
