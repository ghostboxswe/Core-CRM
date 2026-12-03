import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DealForm } from "@/components/deals/deal-form";
import { LogCallButton } from "@/components/deals/log-call-button";
import { DealNotes } from "@/components/deals/deal-notes";
import { getStageColor, getStageLabel, type DealContact } from "@/types/database";
import { formatDate } from "@/lib/utils";
import { ArrowLeft, Mail, Phone } from "lucide-react";

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const profile = await getCurrentProfile();

  const [{ data: deal }, { data: agents }, { data: contacts }] =
    await Promise.all([
      supabase
        .from("deals")
        .select(
          "*, organization:organizations(*), assigned_agent:profiles!deals_assigned_agent_id_fkey(*), deal_contacts(*, contact:contacts(*))"
        )
        .eq("id", id)
        .single(),
      supabase.from("profiles").select("id, first_name, last_name, role").eq("status", "active"),
      supabase.from("contacts").select("id, name, email").order("name"),
    ]);

  if (!deal) notFound();

  const [{ data: activity }, { data: notes }] = await Promise.all([
    supabase
      .from("activity_log")
      .select("*, user:profiles(first_name, last_name)")
      .eq("entity_type", "deal")
      .eq("entity_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("deal_notes")
      .select("*, author:profiles(first_name, last_name)")
      .eq("deal_id", id)
      .order("created_at", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/deals"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="page-title">
              {deal.organization?.name}
            </h1>
            <Badge className={getStageColor(deal.stage)}>
              {getStageLabel(deal.stage)}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {deal.organization?.state} · {deal.organization?.employee_size}
          </p>
        </div>
        <LogCallButton dealId={deal.id} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Edit Deal</CardTitle>
            </CardHeader>
            <CardContent>
              <DealForm
                deal={deal}
                agents={agents ?? []}
                contacts={contacts ?? []}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Key Dates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Next step due</span>
                <span>{formatDate(deal.next_step_due)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last contacted</span>
                <span>{formatDate(deal.last_contacted)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ideal close</span>
                <span>{formatDate(deal.ideal_close_date)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Linked Contacts</CardTitle>
            </CardHeader>
            <CardContent>
              {!deal.deal_contacts?.length ? (
                <p className="text-sm text-muted-foreground">No contacts linked</p>
              ) : (
                <ul className="space-y-3">
                  {deal.deal_contacts.map((dc: DealContact) => (
                    <li
                      key={dc.id}
                      className="rounded-lg border border-border p-3"
                    >
                      <p className="text-xs font-medium uppercase text-muted-foreground">
                        {dc.role.replace("_", " ")}
                      </p>
                      <p className="font-medium">{dc.contact?.name}</p>
                      <div className="mt-1 flex gap-2">
                        {dc.contact?.email && (
                          <a
                            href={`mailto:${dc.contact.email}`}
                            className="inline-flex items-center gap-1 text-xs text-brand-teal"
                          >
                            <Mail className="h-3 w-3" /> Email
                          </a>
                        )}
                        {dc.contact?.phone && (
                          <a
                            href={`tel:${dc.contact.phone}`}
                            className="inline-flex items-center gap-1 text-xs text-brand-teal"
                          >
                            <Phone className="h-3 w-3" /> Call
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {profile && (
                <DealNotes
                  dealId={deal.id}
                  notes={notes ?? []}
                  currentUserId={profile.id}
                  isAdmin={profile.role === "admin"}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity</CardTitle>
            </CardHeader>
            <CardContent>
              {!activity?.length ? (
                <p className="text-sm text-muted-foreground">No activity yet</p>
              ) : (
                <ul className="space-y-2">
                  {activity.map((a) => (
                    <li key={a.id} className="text-sm">
                      <span className="font-medium">
                        {a.user?.first_name} {a.user?.last_name}
                      </span>{" "}
                      <span className="text-muted-foreground">{a.action}</span>
                      <p className="text-xs text-muted-foreground/70">
                        {formatDate(a.created_at)}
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
