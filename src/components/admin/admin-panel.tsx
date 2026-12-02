"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createTeamMember,
  resetAgentOnboarding,
  sendAgentOnboarding,
  setAgentTempPassword,
  updateProfile,
} from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminSettings } from "@/components/admin/admin-settings";
import { OnboardingLinkDialog } from "@/components/admin/onboarding-link-dialog";
import { TempPasswordDialog } from "@/components/admin/temp-password-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ActivityLog, Profile, SystemSettings } from "@/types/database";
import { getStageColor, type DealStage } from "@/types/database";
import { getOnboardingLabel } from "@/lib/onboarding";
import { formatDateTime } from "@/lib/utils";
import { toast } from "sonner";
import {
  CheckSquare,
  Handshake,
  KeyRound,
  Plus,
  RotateCcw,
  Send,
  UserPlus,
  Users,
} from "lucide-react";
import type { AdminStats, AgentWorkload } from "@/app/(dashboard)/admin/page";

function formatAction(action: string) {
  return action.replace(/_/g, " ");
}

function formatEntityType(type: string) {
  return type.replace(/_/g, " ");
}

export function AdminPanel({
  profiles,
  settings,
  stats,
  workload,
  activity,
}: {
  profiles: Profile[];
  settings: SystemSettings | null;
  stats: AdminStats;
  workload: Record<string, AgentWorkload>;
  activity: ActivityLog[];
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [passwordAgent, setPasswordAgent] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);
  const [tempPasswordInput, setTempPasswordInput] = useState("");
  const [settingPassword, setSettingPassword] = useState(false);
  const [tempPasswordResult, setTempPasswordResult] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [linkDialog, setLinkDialog] = useState<{
    name: string;
    email: string;
    link: string;
    reason: string;
  } | null>(null);
  const [newMember, setNewMember] = useState({
    first_name: "",
    last_name: "",
    email: "",
    role: "agent" as "admin" | "agent",
    licensed: false,
    password: "",
  });

  const recentActivity = activity.slice(0, 10);
  const agents = profiles.filter((p) => p.role === "agent");
  const pendingOnboarding = agents.filter((p) => !p.onboarding_completed_at).length;

  async function handleProfileUpdate(
    id: string,
    field: "role" | "status" | "licensed",
    value: string | boolean
  ) {
    const result = await updateProfile(id, { [field]: value });
    if (result.error) toast.error(result.error);
    else {
      toast.success("Team member updated");
      router.refresh();
    }
  }

  async function handleCreateMember(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    const result = await createTeamMember({
      ...newMember,
      password: newMember.role === "agent" ? newMember.password || undefined : undefined,
    });
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Team member created");
      setAddOpen(false);
      if ("tempPassword" in result && result.tempPassword) {
        setTempPasswordResult({
          name: `${newMember.first_name} ${newMember.last_name}`.trim(),
          email: newMember.email.trim().toLowerCase(),
          password: result.tempPassword,
        });
      }
      setNewMember({
        first_name: "",
        last_name: "",
        email: "",
        role: "agent",
        licensed: false,
        password: "",
      });
      router.refresh();
    }
    setCreating(false);
  }

  async function handleSetTempPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordAgent) return;
    setSettingPassword(true);
    const result = await setAgentTempPassword(
      passwordAgent.id,
      tempPasswordInput || undefined
    );
    if ("error" in result && result.error) {
      toast.error(result.error);
    } else if ("tempPassword" in result && result.tempPassword) {
      toast.success(`Temporary password set for ${passwordAgent.name}`);
      setPasswordAgent(null);
      setTempPasswordInput("");
      setTempPasswordResult({
        name: result.agentName ?? passwordAgent.name,
        email: result.agentEmail ?? passwordAgent.email,
        password: result.tempPassword,
      });
      router.refresh();
    }
    setSettingPassword(false);
  }

  async function handleResetOnboarding(id: string, name: string) {
    setResettingId(id);
    const result = await resetAgentOnboarding(id);
    if ("error" in result && result.error) {
      toast.error(result.error);
    } else {
      toast.success(`${name} will see onboarding on next login`);
      router.refresh();
    }
    setResettingId(null);
  }

  async function handleSendOnboarding(id: string, name: string, email: string) {
    setSendingId(id);
    const result = await sendAgentOnboarding(id);
    if ("error" in result && result.error) {
      toast.error(result.error);
    } else if ("emailed" in result && result.emailed) {
      const via =
        "method" in result && result.method === "resend" ? " via Resend" : "";
      const manualLink = "link" in result ? result.link : undefined;
      toast.success(
        `Onboarding email sent to ${name}${via}. If it doesn't arrive, share the link manually.`,
        manualLink
          ? {
              duration: 10000,
              action: {
                label: "Copy link",
                onClick: () => {
                  navigator.clipboard
                    .writeText(manualLink)
                    .then(() => toast.success("Onboarding link copied"))
                    .catch(() => toast.error("Could not copy link"));
                },
              },
            }
          : undefined
      );
      router.refresh();
    } else if ("link" in result && result.link) {
      setLinkDialog({
        name,
        email,
        link: result.link,
        reason:
          ("reason" in result && result.reason) ||
          "Share this secure link with the agent manually.",
      });
      router.refresh();
    } else {
      toast.success(`Onboarding sent to ${name}`);
      router.refresh();
    }
    setSendingId(null);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Deals</CardTitle>
            <Handshake className="h-4 w-4 text-brand-teal" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.activeDeals}</p>
            <p className="text-xs text-muted-foreground">{stats.deals} total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Contacts</CardTitle>
            <Users className="h-4 w-4 text-brand-teal-muted" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.contacts}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Leads</CardTitle>
            <UserPlus className="h-4 w-4 text-brand-teal" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.leads}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Tasks</CardTitle>
            <CheckSquare className="h-4 w-4 text-brand-teal-muted" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.openTasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Team</CardTitle>
            <Users className="h-4 w-4 text-brand-teal" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{profiles.length}</p>
            <p className="text-xs text-muted-foreground">
              {profiles.filter((p) => p.status === "active").length} active ·{" "}
              {profiles.filter((p) => p.licensed).length} licensed
            </p>
          </CardContent>
        </Card>
      </div>

      <AdminSettings settings={settings} profiles={profiles} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pipeline by Stage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.stageCounts.map((stage) => (
              <div
                key={stage.value}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <Badge className={getStageColor(stage.value as DealStage)}>
                  {stage.label}
                </Badge>
                <span className="text-lg font-semibold">{stage.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Agent Performance</CardTitle>
          </CardHeader>
            <CardContent>
              {!agents.length ? (
                <p className="text-sm text-muted-foreground">No agents on the team</p>
              ) : (
                <ul className="space-y-3">
                  {agents.map((member) => {
                    const w = workload[member.id];
                    return (
                      <li
                        key={member.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {member.first_name} {member.last_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {w?.activeDeals ?? 0} active deals · {w?.closedWon ?? 0} won
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge variant="outline">{w?.leads ?? 0} leads</Badge>
                          <Badge variant="outline">{w?.openTasks ?? 0} tasks</Badge>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Team Management</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                {profiles.filter((p) => p.role === "agent" && p.status === "active").length}{" "}
                active agents · {pendingOnboarding} pending onboarding
              </p>
            </div>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger
                render={
                  <Button size="sm" className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Member
                  </Button>
                }
              />
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Add Team Member</DialogTitle>
                  <DialogDescription>
                    {newMember.role === "agent"
                      ? "Creates a new agent login. Set a temporary password below, or leave blank to auto-generate one."
                      : "Creates a new admin login. Default password is CoreSupport2026! unless changed in environment settings."}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateMember} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="first_name">First name</Label>
                      <Input
                        id="first_name"
                        required
                        value={newMember.first_name}
                        onChange={(e) =>
                          setNewMember((m) => ({ ...m, first_name: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="last_name">Last name</Label>
                      <Input
                        id="last_name"
                        required
                        value={newMember.last_name}
                        onChange={(e) =>
                          setNewMember((m) => ({ ...m, last_name: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={newMember.email}
                      onChange={(e) =>
                        setNewMember((m) => ({ ...m, email: e.target.value }))
                      }
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Role</Label>
                      <Select
                        value={newMember.role}
                        onValueChange={(v) =>
                          v &&
                          setNewMember((m) => ({
                            ...m,
                            role: v as "admin" | "agent",
                            password: v === "admin" ? "" : m.password,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="agent">Agent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-end gap-3 pb-1">
                      <Switch
                        id="licensed"
                        checked={newMember.licensed}
                        onCheckedChange={(checked) =>
                          setNewMember((m) => ({ ...m, licensed: checked }))
                        }
                      />
                      <Label htmlFor="licensed">Licensed</Label>
                    </div>
                  </div>
                  {newMember.role === "agent" && (
                    <div className="space-y-2">
                      <Label htmlFor="temp_password">Temporary password</Label>
                      <Input
                        id="temp_password"
                        type="text"
                        autoComplete="off"
                        minLength={8}
                        value={newMember.password}
                        onChange={(e) =>
                          setNewMember((m) => ({ ...m, password: e.target.value }))
                        }
                        placeholder="Leave blank to auto-generate"
                      />
                      <p className="text-xs text-muted-foreground">
                        Shown once after creation so you can share it with the agent.
                      </p>
                    </div>
                  )}
                  <DialogFooter>
                    <Button type="submit" disabled={creating}>
                      {creating ? "Creating…" : "Create Member"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Licensed</TableHead>
                    <TableHead>Onboarding</TableHead>
                    <TableHead className="text-right">Deals</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profiles.map((member) => {
                    const w = workload[member.id];
                    return (
                      <TableRow key={member.id}>
                        <TableCell className="font-medium">
                          {member.first_name} {member.last_name}
                        </TableCell>
                        <TableCell className="max-w-[160px] truncate">
                          {member.email}
                        </TableCell>
                        <TableCell>
                          <Select
                            value={member.role}
                            onValueChange={(v) =>
                              v && handleProfileUpdate(member.id, "role", v)
                            }
                          >
                            <SelectTrigger className="w-28">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="agent">Agent</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={member.status}
                            onValueChange={(v) =>
                              v && handleProfileUpdate(member.id, "status", v)
                            }
                          >
                            <SelectTrigger className="w-28">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={member.licensed}
                            onCheckedChange={(checked) =>
                              handleProfileUpdate(member.id, "licensed", checked)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          {member.role === "admin" ? (
                            <span className="text-xs text-muted-foreground">—</span>
                          ) : (
                            <div className="flex flex-col gap-1.5">
                              <Badge
                                variant={
                                  member.onboarding_completed_at ? "default" : "outline"
                                }
                                className="w-fit"
                              >
                                {getOnboardingLabel(member)}
                              </Badge>
                              {member.onboarding_completed_at && (
                                <p className="text-[10px] text-muted-foreground">
                                  {formatDateTime(member.onboarding_completed_at)}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 gap-1 px-2 text-xs text-brand-teal hover:text-brand-teal"
                                  disabled={sendingId === member.id || member.status !== "active"}
                                  onClick={() =>
                                    handleSendOnboarding(
                                      member.id,
                                      `${member.first_name} ${member.last_name}`,
                                      member.email
                                    )
                                  }
                                >
                                  <Send className="h-3 w-3" />
                                  {sendingId === member.id ? "Sending…" : "Send onboarding"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-brand-teal"
                                  onClick={() => {
                                    setPasswordAgent({
                                      id: member.id,
                                      name: `${member.first_name} ${member.last_name}`,
                                      email: member.email,
                                    });
                                    setTempPasswordInput("");
                                  }}
                                >
                                  <KeyRound className="h-3 w-3" />
                                  Temp password
                                </Button>
                                {member.onboarding_completed_at && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-brand-teal"
                                    disabled={resettingId === member.id}
                                    onClick={() =>
                                      handleResetOnboarding(
                                        member.id,
                                        `${member.first_name} ${member.last_name}`
                                      )
                                    }
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    {resettingId === member.id ? "Resetting…" : "Reset"}
                                  </Button>
                                )}
                              </div>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">{w?.activeDeals ?? 0}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {!recentActivity.length ? (
              <p className="text-sm text-muted-foreground">No activity recorded yet</p>
            ) : (
              <ul className="space-y-3">
                {recentActivity.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-lg border border-border p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">
                        {entry.user
                          ? `${entry.user.first_name} ${entry.user.last_name}`
                          : "Unknown"}
                      </p>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {formatAction(entry.action)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatEntityType(entry.entity_type)} ·{" "}
                      {formatDateTime(entry.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={!!passwordAgent}
        onOpenChange={(open) => {
          if (!open) {
            setPasswordAgent(null);
            setTempPasswordInput("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set temporary password</DialogTitle>
            <DialogDescription>
              Create a temporary password for {passwordAgent?.name}. Leave blank
              to auto-generate one.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSetTempPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="existing_temp_password">Temporary password</Label>
              <Input
                id="existing_temp_password"
                type="text"
                autoComplete="off"
                minLength={8}
                value={tempPasswordInput}
                onChange={(e) => setTempPasswordInput(e.target.value)}
                placeholder="Leave blank to auto-generate"
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={settingPassword} className="gap-2">
                <KeyRound className="h-4 w-4" />
                {settingPassword ? "Setting…" : "Set password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <TempPasswordDialog
        open={!!tempPasswordResult}
        onOpenChange={(open) => !open && setTempPasswordResult(null)}
        agentName={tempPasswordResult?.name ?? ""}
        agentEmail={tempPasswordResult?.email ?? ""}
        password={tempPasswordResult?.password ?? ""}
      />

      <OnboardingLinkDialog
        open={!!linkDialog}
        onOpenChange={(open) => !open && setLinkDialog(null)}
        agentName={linkDialog?.name ?? ""}
        agentEmail={linkDialog?.email ?? ""}
        link={linkDialog?.link ?? ""}
        reason={linkDialog?.reason ?? ""}
      />
    </div>
  );
}
