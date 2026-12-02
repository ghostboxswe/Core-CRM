"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { exportAllData, updateSystemSettings } from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEAL_STAGES, type DealStage, type Profile, type SystemSettings } from "@/types/database";
import { toast } from "sonner";
import { Download, Save } from "lucide-react";

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

type SettingSwitchProps = {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

function SettingSwitch({ label, description, checked, onCheckedChange }: SettingSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Label>{label}</Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

export function AdminSettings({
  settings,
  profiles,
}: {
  settings: SystemSettings | null;
  profiles: Profile[];
}) {
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [savingOrg, setSavingOrg] = useState(false);

  const [maintenance, setMaintenance] = useState(settings?.maintenance_mode ?? false);
  const [backups, setBackups] = useState(settings?.backup_enabled ?? true);
  const [allowExports, setAllowExports] = useState(settings?.allow_agent_exports ?? false);
  const [allowDelete, setAllowDelete] = useState(settings?.allow_agent_delete_deals ?? false);
  const [requireLicensed, setRequireLicensed] = useState(settings?.require_licensed_agents ?? false);
  const [activityLog, setActivityLog] = useState(settings?.activity_log_enabled ?? true);
  const [autoAssignLeads, setAutoAssignLeads] = useState(settings?.auto_assign_new_leads ?? false);

  const [companyName, setCompanyName] = useState(settings?.company_name ?? "Core Support Peer Solutions");
  const [companyTagline, setCompanyTagline] = useState(
    settings?.company_tagline ?? "Connection Without Judgment … Support Without Fear"
  );
  const [supportEmail, setSupportEmail] = useState(settings?.support_email ?? "");
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    settings?.maintenance_message ??
      "System is in maintenance mode. Only administrators can sign in."
  );
  const [defaultDealStage, setDefaultDealStage] = useState<DealStage>(
    settings?.default_deal_stage ?? "prospect"
  );
  const [defaultLeadAgent, setDefaultLeadAgent] = useState(
    settings?.default_lead_agent_id ?? ""
  );

  const activeAgents = profiles.filter((p) => p.role === "agent" && p.status === "active");

  async function saveToggle(
    field: Parameters<typeof updateSystemSettings>[0],
    value: boolean,
    revert: (v: boolean) => void
  ) {
    const result = await updateSystemSettings(field);
    if (result.error) {
      toast.error(result.error);
      revert(!value);
    } else {
      router.refresh();
    }
  }

  async function handleMaintenance(checked: boolean) {
    setMaintenance(checked);
    await saveToggle({ maintenance_mode: checked }, checked, setMaintenance);
  }

  async function handleBackups(checked: boolean) {
    setBackups(checked);
    await saveToggle({ backup_enabled: checked }, checked, setBackups);
  }

  async function handleAllowExports(checked: boolean) {
    setAllowExports(checked);
    await saveToggle({ allow_agent_exports: checked }, checked, setAllowExports);
  }

  async function handleAllowDelete(checked: boolean) {
    setAllowDelete(checked);
    await saveToggle({ allow_agent_delete_deals: checked }, checked, setAllowDelete);
  }

  async function handleRequireLicensed(checked: boolean) {
    setRequireLicensed(checked);
    await saveToggle({ require_licensed_agents: checked }, checked, setRequireLicensed);
  }

  async function handleActivityLog(checked: boolean) {
    setActivityLog(checked);
    await saveToggle({ activity_log_enabled: checked }, checked, setActivityLog);
  }

  async function handleAutoAssignLeads(checked: boolean) {
    setAutoAssignLeads(checked);
    await saveToggle({ auto_assign_new_leads: checked }, checked, setAutoAssignLeads);
  }

  async function handleDefaultDealStage(value: string | null) {
    if (!value) return;
    const stage = value as DealStage;
    setDefaultDealStage(stage);
    const result = await updateSystemSettings({ default_deal_stage: stage });
    if (result.error) toast.error(result.error);
    else router.refresh();
  }

  async function handleDefaultLeadAgent(value: string | null) {
    const agentId = value && value !== "none" ? value : null;
    setDefaultLeadAgent(agentId ?? "");
    const result = await updateSystemSettings({ default_lead_agent_id: agentId });
    if (result.error) toast.error(result.error);
    else router.refresh();
  }

  async function handleSaveOrganization(e: React.FormEvent) {
    e.preventDefault();
    setSavingOrg(true);
    const result = await updateSystemSettings({
      company_name: companyName.trim(),
      company_tagline: companyTagline.trim(),
      support_email: supportEmail.trim() || null,
      maintenance_message: maintenanceMessage.trim(),
    });
    if (result.error) toast.error(result.error);
    else {
      toast.success("Organization settings saved");
      router.refresh();
    }
    setSavingOrg(false);
  }

  async function handleExport(format: "json" | "csv") {
    setExporting(true);
    const data = await exportAllData();
    if ("error" in data && data.error) {
      toast.error(data.error);
      setExporting(false);
      return;
    }

    const date = new Date().toISOString().slice(0, 10);

    if (format === "json") {
      downloadFile(
        JSON.stringify(data, null, 2),
        `coresupport-crm-export-${date}.json`,
        "application/json"
      );
    } else {
      const rows = [
        ["Type", "ID", "Summary", "Created"],
        ...(data.deals as { id: string; stage: string; created_at: string; organization?: { name: string } }[]).map(
          (d) => ["Deal", d.id, `${d.organization?.name ?? "Unknown"} (${d.stage})`, d.created_at]
        ),
        ...(data.leads as { id: string; name: string; status: string; created_at: string }[]).map(
          (l) => ["Lead", l.id, `${l.name} (${l.status})`, l.created_at]
        ),
        ...(data.contacts as { id: string; name: string; created_at: string }[]).map(
          (c) => ["Contact", c.id, c.name, c.created_at]
        ),
      ];
      const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
      downloadFile(csv, `coresupport-crm-export-${date}.csv`, "text/csv");
    }

    toast.success(`${format.toUpperCase()} export downloaded`);
    setExporting(false);
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Organization</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveOrganization} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company_name">Company name</Label>
              <Input
                id="company_name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company_tagline">Tagline</Label>
              <Input
                id="company_tagline"
                value={companyTagline}
                onChange={(e) => setCompanyTagline(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="support_email">Support email</Label>
              <Input
                id="support_email"
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="support@example.com"
              />
            </div>
            <Button type="submit" size="sm" disabled={savingOrg} className="gap-2">
              <Save className="h-4 w-4" />
              {savingOrg ? "Saving…" : "Save organization"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Access & Security</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <SettingSwitch
            label="Maintenance Mode"
            description="Restrict CRM access to admins only"
            checked={maintenance}
            onCheckedChange={handleMaintenance}
          />
          <div className="space-y-2">
            <Label htmlFor="maintenance_message">Maintenance message</Label>
            <Textarea
              id="maintenance_message"
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              rows={3}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                const result = await updateSystemSettings({
                  maintenance_message: maintenanceMessage.trim(),
                });
                if (result.error) toast.error(result.error);
                else toast.success("Maintenance message saved");
              }}
            >
              Save message
            </Button>
          </div>
          <SettingSwitch
            label="Require Licensed Agents"
            description="Only licensed agents can be assigned deals and leads"
            checked={requireLicensed}
            onCheckedChange={handleRequireLicensed}
          />
          <SettingSwitch
            label="Allow Agent Exports"
            description="Let agents export their own CRM data"
            checked={allowExports}
            onCheckedChange={handleAllowExports}
          />
          <SettingSwitch
            label="Allow Agent Deal Deletion"
            description="Let agents delete their assigned deals"
            checked={allowDelete}
            onCheckedChange={handleAllowDelete}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>CRM Defaults</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Default deal stage</Label>
            <Select value={defaultDealStage} onValueChange={handleDefaultDealStage}>
              <SelectTrigger>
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
            <p className="text-xs text-muted-foreground">
              Applied when new deals are created
            </p>
          </div>
          <SettingSwitch
            label="Auto-Assign New Leads"
            description="Route all new leads to a default agent"
            checked={autoAssignLeads}
            onCheckedChange={handleAutoAssignLeads}
          />
          <div className="space-y-2">
            <Label>Default lead agent</Label>
            <Select
              value={defaultLeadAgent || "none"}
              onValueChange={handleDefaultLeadAgent}
              disabled={!autoAssignLeads}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select agent" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not set</SelectItem>
                {activeAgents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id}>
                    {agent.first_name} {agent.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data & Backups</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <SettingSwitch
            label="Auto-Backups"
            description="Daily automated backups via Supabase"
            checked={backups}
            onCheckedChange={handleBackups}
          />
          <SettingSwitch
            label="Activity Logging"
            description="Record user actions in the activity log"
            checked={activityLog}
            onCheckedChange={handleActivityLog}
          />
          <div className="space-y-2">
            <Label>Data export</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => handleExport("json")}
                disabled={exporting}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Export JSON
              </Button>
              <Button
                onClick={() => handleExport("csv")}
                disabled={exporting}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
