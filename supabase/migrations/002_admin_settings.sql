-- Extended admin / system settings

ALTER TABLE system_settings
  ADD COLUMN IF NOT EXISTS company_name TEXT NOT NULL DEFAULT 'Core Support Peer Solutions',
  ADD COLUMN IF NOT EXISTS company_tagline TEXT NOT NULL DEFAULT 'Connection Without Judgment … Support Without Fear',
  ADD COLUMN IF NOT EXISTS support_email TEXT DEFAULT 'cspeersolutions@gmail.com',
  ADD COLUMN IF NOT EXISTS maintenance_message TEXT NOT NULL DEFAULT 'System is in maintenance mode. Only administrators can sign in.',
  ADD COLUMN IF NOT EXISTS allow_agent_exports BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS allow_agent_delete_deals BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS require_licensed_agents BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS activity_log_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS auto_assign_new_leads BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS default_lead_agent_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS default_deal_stage deal_stage NOT NULL DEFAULT 'prospect';
