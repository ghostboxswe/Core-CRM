import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { LeadForm } from "@/components/leads/lead-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

export default async function NewLeadPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  const { data: agents } = await supabase
    .from("profiles")
    .select("id, first_name, last_name")
    .eq("status", "active")
    .order("first_name");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/leads" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="page-title">New Lead / Prospect</h1>
          <p className="text-sm text-muted-foreground">
            Add a new opportunity to your pipeline
          </p>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Lead Details</CardTitle>
        </CardHeader>
        <CardContent>
          <LeadForm
            agents={agents ?? []}
            defaultAgentId={profile?.id}
            isAdmin={isAdmin}
            redirectTo="/leads"
          />
        </CardContent>
      </Card>
    </div>
  );
}
