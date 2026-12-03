"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createDeal,
  setDealContact,
  updateDeal,
} from "@/lib/actions/deals";
import { createOrganization } from "@/lib/actions/contacts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CLOSE_REASONS,
  DEAL_CONTACT_ROLES,
  DEAL_STAGES,
  type Deal,
  type DealStage,
} from "@/types/database";
import { toast } from "sonner";

type Agent = { id: string; first_name: string; last_name: string; role: string };
type Org = { id: string; name: string; state: string | null };
type ContactOption = { id: string; name: string; email: string | null };

export function DealForm({
  deal,
  agents,
  organizations = [],
  contacts = [],
  defaultAgentId,
}: {
  deal?: Deal;
  agents: Agent[];
  organizations?: Org[];
  contacts?: ContactOption[];
  defaultAgentId?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [orgMode, setOrgMode] = useState<"existing" | "new">(
    organizations.length && !deal ? "existing" : "new"
  );
  const [organizationId, setOrganizationId] = useState(
    deal?.organization_id ?? ""
  );
  const [assignedAgentId, setAssignedAgentId] = useState(
    deal?.assigned_agent_id ?? defaultAgentId ?? ""
  );
  const [stage, setStage] = useState<DealStage>(deal?.stage ?? "prospect");
  const [closeReason, setCloseReason] = useState("");
  const [contactRoles, setContactRoles] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    deal?.deal_contacts?.forEach((dc) => {
      initial[dc.role] = dc.contact_id;
    });
    return initial;
  });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);

    let orgId = organizationId;
    if (orgMode === "new" || !orgId) {
      const orgResult = await createOrganization({
        name: String(fd.get("org_name")),
        state: String(fd.get("org_state") || "") || undefined,
        employee_size: String(fd.get("employee_size") || "") || undefined,
      });
      if (orgResult.error) {
        toast.error(orgResult.error);
        setLoading(false);
        return;
      }
      orgId = orgResult.data!.id;
    }

    const payload = {
      organization_id: orgId,
      assigned_agent_id: assignedAgentId,
      stage,
      notes: String(fd.get("notes") || "") || undefined,
      next_step: String(fd.get("next_step") || "") || undefined,
      next_step_due: String(fd.get("next_step_due") || "") || undefined,
      last_contacted: String(fd.get("last_contacted") || "") || undefined,
      barriers: String(fd.get("barriers") || "") || undefined,
      ideal_close_date: String(fd.get("ideal_close_date") || "") || undefined,
    };

    if (deal) {
      const result = await updateDeal(
        deal.id,
        payload,
        stage.startsWith("closed") && closeReason
          ? { close_reason: closeReason }
          : undefined
      );
      if ("error" in result && result.error) toast.error(result.error);
      else {
        for (const role of DEAL_CONTACT_ROLES) {
          const contactId = contactRoles[role.value];
          if (contactId) {
            await setDealContact(deal.id, contactId, role.value);
          }
        }
        toast.success("Deal updated");
        router.refresh();
      }
    } else {
      const result = await createDeal(payload);
      if ("error" in result && result.error) toast.error(result.error);
      else if ("data" in result && result.data) {
        toast.success("Deal created");
        router.push(`/deals/${result.data.id}`);
      }
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!deal && organizations.length > 0 && (
        <div className="flex gap-2">
          <Button
            type="button"
            variant={orgMode === "existing" ? "default" : "outline"}
            size="sm"
            onClick={() => setOrgMode("existing")}
          >
            Existing Org
          </Button>
          <Button
            type="button"
            variant={orgMode === "new" ? "default" : "outline"}
            size="sm"
            onClick={() => setOrgMode("new")}
          >
            New Org
          </Button>
        </div>
      )}

      {orgMode === "existing" && !deal ? (
        <div className="space-y-2">
          <Label>Organization</Label>
          <Select value={organizationId} onValueChange={(v) => v && setOrganizationId(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select organization" />
            </SelectTrigger>
            <SelectContent>
              {organizations.map((org) => (
                <SelectItem key={org.id} value={org.id}>
                  {org.name} {org.state ? `(${org.state})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="org_name">Organization Name</Label>
            <Input
              id="org_name"
              name="org_name"
              defaultValue={deal?.organization?.name}
              required={orgMode === "new" || !!deal}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="org_state">State</Label>
            <Input
              id="org_state"
              name="org_state"
              defaultValue={deal?.organization?.state ?? ""}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="employee_size">Employee Size</Label>
            <Input
              id="employee_size"
              name="employee_size"
              defaultValue={deal?.organization?.employee_size ?? ""}
              placeholder="e.g. 90 First Responders"
            />
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Assigned Agent</Label>
          <Select value={assignedAgentId} onValueChange={(v) => v && setAssignedAgentId(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select agent" />
            </SelectTrigger>
            <SelectContent>
              {agents.map((agent) => (
                <SelectItem key={agent.id} value={agent.id}>
                  {agent.first_name} {agent.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Deal Stage</Label>
          <Select value={stage} onValueChange={(v) => v && setStage(v as DealStage)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DEAL_STAGES.map((stage) => (
                <SelectItem key={stage.value} value={stage.value}>
                  {stage.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {(stage === "closed_won" || stage === "closed_lost") && (
        <div className="space-y-2 rounded-lg border border-border p-4">
          <Label>
            {stage === "closed_won" ? "Win reason" : "Loss reason"}
          </Label>
          <Select value={closeReason} onValueChange={(v) => v && setCloseReason(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a reason" />
            </SelectTrigger>
            <SelectContent>
              {CLOSE_REASONS[stage].map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="notes">Notes / Summary</Label>
        <Textarea id="notes" name="notes" defaultValue={deal?.notes ?? ""} rows={3} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="next_step">Next Step</Label>
          <Input id="next_step" name="next_step" defaultValue={deal?.next_step ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="next_step_due">Next Step Due</Label>
          <Input
            id="next_step_due"
            name="next_step_due"
            type="date"
            defaultValue={deal?.next_step_due ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="last_contacted">Last Contacted</Label>
          <Input
            id="last_contacted"
            name="last_contacted"
            type="date"
            defaultValue={deal?.last_contacted ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ideal_close_date">Ideal Close Date</Label>
          <Input
            id="ideal_close_date"
            name="ideal_close_date"
            type="date"
            defaultValue={deal?.ideal_close_date ?? ""}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="barriers">Barriers to Signing</Label>
        <Textarea
          id="barriers"
          name="barriers"
          defaultValue={deal?.barriers ?? ""}
          rows={2}
        />
      </div>

      {deal && contacts.length > 0 && (
        <div className="space-y-4 rounded-lg border border-border p-4">
          <p className="text-sm font-medium text-foreground">Linked Contacts</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {DEAL_CONTACT_ROLES.map((role) => (
                <div key={role.value} className="space-y-2">
                  <Label>{role.label}</Label>
                  <Select
                    value={contactRoles[role.value] ?? ""}
                    onValueChange={(v) =>
                      v &&
                      setContactRoles((prev) => ({ ...prev, [role.value]: v }))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select contact" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {contacts.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
          </div>
        </div>
      )}

      <Button type="submit" disabled={loading} className="h-11 w-full sm:w-auto">
        {loading ? "Saving..." : deal ? "Update Deal" : "Create Deal"}
      </Button>
    </form>
  );
}
