"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createLead, convertLeadToDeal, updateLead } from "@/lib/actions/leads";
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
import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/types/database";
import { toast } from "sonner";

type Agent = { id: string; first_name: string; last_name: string };

export function LeadActions({ lead }: { lead: Lead }) {
  const router = useRouter();
  const [status, setStatus] = useState(lead.status);
  const [loading, setLoading] = useState(false);

  async function handleConvert() {
    setLoading(true);
    const result = await convertLeadToDeal(lead.id);
    if ("error" in result && result.error) toast.error(result.error);
    else if ("data" in result && result.data) {
      toast.success("Lead converted to deal");
      router.push(`/deals/${result.data.id}`);
    }
    setLoading(false);
  }

  async function handleStatusChange(value: string | null) {
    if (!value) return;
    setStatus(value as LeadStatus);
    const result = await updateLead(lead.id, { status: value as LeadStatus });
    if ("error" in result && result.error) toast.error(result.error);
    else toast.success("Status updated");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Select value={status} onValueChange={handleStatusChange}>
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LEAD_STATUSES.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {lead.status !== "converted" && (
        <Button onClick={handleConvert} disabled={loading} size="sm">
          Convert to Deal
        </Button>
      )}
    </div>
  );
}

export function LeadForm({
  agents,
  defaultAgentId,
  isAdmin = true,
  redirectTo,
}: {
  agents: Agent[];
  defaultAgentId?: string;
  isAdmin?: boolean;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [agentId, setAgentId] = useState(defaultAgentId ?? "");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!agentId) {
      toast.error("Select an assigned agent");
      return;
    }
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const result = await createLead({
      name: String(fd.get("name")),
      email: String(fd.get("email") || "") || undefined,
      phone: String(fd.get("phone") || "") || undefined,
      organization_name: String(fd.get("organization_name") || "") || undefined,
      state: String(fd.get("state") || "") || undefined,
      source: String(fd.get("source") || "") || undefined,
      notes: String(fd.get("notes") || "") || undefined,
      assigned_agent_id: agentId,
    });
    if ("error" in result && result.error) toast.error(result.error);
    else {
      toast.success("Lead created");
      if (redirectTo) router.push(redirectTo);
      else router.refresh();
      (e.target as HTMLFormElement).reset();
    }
    setLoading(false);
  }

  const visibleAgents =
    isAdmin || !defaultAgentId
      ? agents
      : agents.filter((a) => a.id === defaultAgentId);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="name">Contact name</Label>
          <Input id="name" name="name" required placeholder="Jane Smith" className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="organization_name">Organization</Label>
          <Input id="organization_name" name="organization_name" className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="state">State</Label>
          <Input id="state" name="state" className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" type="tel" className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="source">Source</Label>
          <Input id="source" name="source" placeholder="Referral, website..." className="h-11" />
        </div>
        <div className="space-y-2">
          <Label>Assigned Agent</Label>
          <Select
            value={agentId}
            onValueChange={(v) => v && setAgentId(v)}
            disabled={!isAdmin && visibleAgents.length <= 1}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select agent" />
            </SelectTrigger>
            <SelectContent>
              {visibleAgents.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.first_name} {a.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" rows={2} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={loading} className="h-11">
          {loading ? "Saving..." : "Add Lead / Prospect"}
        </Button>
        {redirectTo && (
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={loading}
            onClick={() => router.push(redirectTo)}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
