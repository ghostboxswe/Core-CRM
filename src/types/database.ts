export type UserRole = "admin" | "agent";
export type UserStatus = "active" | "inactive";
export type DealStage =
  | "prospect"
  | "booked_demo"
  | "follow_up_demo"
  | "contract_signing"
  | "closed_won"
  | "closed_lost";
export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "open" | "in_progress" | "done";
export type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "lost";
export type DealContactRole =
  | "signer"
  | "point_person"
  | "influencer"
  | "contact_4"
  | "contact_5"
  | "contact_6"
  | "contact_7";

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  licensed: boolean;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  state: string | null;
  employee_size: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Contact {
  id: string;
  name: string;
  description: string | null;
  email: string | null;
  phone: string | null;
  organization_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  organization?: Organization | null;
}

export interface Deal {
  id: string;
  organization_id: string;
  assigned_agent_id: string;
  stage: DealStage;
  notes: string | null;
  next_step: string | null;
  next_step_due: string | null;
  last_contacted: string | null;
  barriers: string | null;
  ideal_close_date: string | null;
  created_at: string;
  updated_at: string;
  organization?: Organization;
  assigned_agent?: Profile;
  deal_contacts?: DealContact[];
}

export interface DealContact {
  id: string;
  deal_id: string;
  contact_id: string;
  role: DealContactRole;
  contact?: Contact;
}

export interface DealNote {
  id: string;
  deal_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  author?: Profile;
}

export interface EventNote {
  id: string;
  event_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  author?: Profile;
}

export interface Task {
  id: string;
  description: string;
  assigned_to: string;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  notes: string | null;
  deal_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  assignee?: Profile;
  deal?: Deal;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  agent_id: string;
  deal_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  agent?: Profile;
  deal?: Deal;
}

export interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  organization_name: string | null;
  state: string | null;
  source: string | null;
  status: LeadStatus;
  notes: string | null;
  assigned_agent_id: string;
  converted_deal_id: string | null;
  created_at: string;
  updated_at: string;
  assigned_agent?: Profile;
}

export interface SystemSettings {
  id: number;
  maintenance_mode: boolean;
  backup_enabled: boolean;
  company_name: string;
  company_tagline: string;
  support_email: string | null;
  maintenance_message: string;
  allow_agent_exports: boolean;
  allow_agent_delete_deals: boolean;
  require_licensed_agents: boolean;
  activity_log_enabled: boolean;
  auto_assign_new_leads: boolean;
  default_lead_agent_id: string | null;
  default_deal_stage: DealStage;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  details: Record<string, unknown> | null;
  created_at: string;
  user?: Profile;
}

export const DEAL_STAGES: { value: DealStage; label: string }[] = [
  { value: "prospect", label: "Prospect" },
  { value: "booked_demo", label: "Booked demo" },
  { value: "follow_up_demo", label: "Follow up demo needed" },
  { value: "contract_signing", label: "Contract needs signing" },
  { value: "closed_won", label: "Closed won" },
  { value: "closed_lost", label: "Closed lost" },
];

export const TASK_PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const TASK_STATUSES: { value: TaskStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
];

export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "converted", label: "Converted" },
  { value: "lost", label: "Lost" },
];

export const CLOSE_REASONS: Record<"closed_won" | "closed_lost", string[]> = {
  closed_won: [
    "Great product fit",
    "Competitive win",
    "Referral",
    "Expanded existing customer",
    "Other",
  ],
  closed_lost: [
    "Price",
    "Chose competitor",
    "No budget",
    "No decision / went dark",
    "Not a fit",
    "Other",
  ],
};

export const DEAL_CONTACT_ROLES: { value: DealContactRole; label: string }[] = [
  { value: "signer", label: "Signer" },
  { value: "point_person", label: "Point person" },
  { value: "influencer", label: "Influencer" },
  { value: "contact_4", label: "Contact 4" },
  { value: "contact_5", label: "Contact 5" },
  { value: "contact_6", label: "Contact 6" },
  { value: "contact_7", label: "Contact 7" },
];

export function getStageLabel(stage: DealStage) {
  return DEAL_STAGES.find((s) => s.value === stage)?.label ?? stage;
}

export function getStageColor(stage: DealStage) {
  const colors: Record<DealStage, string> = {
    prospect: "bg-muted text-muted-foreground",
    booked_demo: "bg-secondary text-brand-teal",
    follow_up_demo: "bg-amber-950/50 text-amber-300",
    contract_signing: "bg-purple-950/50 text-purple-300",
    closed_won: "bg-emerald-950/50 text-emerald-300",
    closed_lost: "bg-red-950/50 text-red-300",
  };
  return colors[stage];
}
