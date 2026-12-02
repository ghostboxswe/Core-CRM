# Data Model — Spreadsheet to Database Mapping

## Deal stages

| Spreadsheet (Lookup table) | PostgreSQL enum |
|---------------------------|-----------------|
| Prospect | `prospect` |
| Booked demo | `booked_demo` |
| Follow up demo needed | `follow_up_demo` |
| Contract needs signing | `contract_signing` |
| Closed won | `closed_won` |
| Close lost / Closed lost | `closed_lost` |

## Deals sheet → `deals` + `organizations`

| Spreadsheet column | Database field |
|-------------------|----------------|
| Org. Name | `organizations.name` |
| State | `organizations.state` |
| Employee Size | `organizations.employee_size` |
| Notes/Summary | `deals.notes` |
| Deal Stage | `deals.stage` |
| Next Step | `deals.next_step` |
| Next Step Completion Date | `deals.next_step_due` |
| Last Contacted | `deals.last_contacted` |
| Barriers to signing | `deals.barriers` |
| Ideal Close date | `deals.ideal_close_date` |
| Contact: Signer … Contact: 7 | `deal_contacts` junction |

## Contacts sheet → `contacts`

| Spreadsheet column | Database field |
|-------------------|----------------|
| Name | `contacts.name` |
| Description | `contacts.description` |
| Email | `contacts.email` |
| Phone | `contacts.phone` |
| Org1–Org5 | `contacts.organization_id` (normalized) |

## Team To-Do → `tasks`

| Spreadsheet column | Database field |
|-------------------|----------------|
| Task Description | `tasks.description` |
| Assigned To | `tasks.assigned_to` |
| Due Date | `tasks.due_date` |
| Priority | `tasks.priority` |
| Status | `tasks.status` |
| Notes | `tasks.notes` |

## Admin sheet → `profiles` + `system_settings`

| Spreadsheet column | Database field |
|-------------------|----------------|
| First Name / Last Name | `profiles.first_name`, `last_name` |
| Role | `profiles.role` |
| Status | `profiles.status` |
| Licensed | `profiles.licensed` |
| Maintenance Mode | `system_settings.maintenance_mode` |
| Auto-Backups | `system_settings.backup_enabled` |

## Agent workspaces → RLS

Each agent sees only their assigned deals, tasks, leads, and calendar events. Admins see all records.
