import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DealForm } from "@/components/deals/deal-form";
import { ArrowLeft } from "lucide-react";

export default async function NewDealPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();

  const [{ data: agents }, { data: organizations }, { data: contacts }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, first_name, last_name, role")
        .eq("status", "active"),
      supabase.from("organizations").select("id, name, state").order("name"),
      supabase.from("contacts").select("id, name, email").order("name"),
    ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/deals"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="page-title">New Deal</h1>
          <p className="text-sm text-muted-foreground">Add a new opportunity</p>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Deal Details</CardTitle>
        </CardHeader>
        <CardContent>
          <DealForm
            agents={agents ?? []}
            organizations={organizations ?? []}
            contacts={contacts ?? []}
            defaultAgentId={profile?.id}
          />
        </CardContent>
      </Card>
    </div>
  );
}
