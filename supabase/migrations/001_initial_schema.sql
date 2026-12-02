-- CoreSupport Peer Solutions CRM Schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('admin', 'agent');
CREATE TYPE user_status AS ENUM ('active', 'inactive');
CREATE TYPE deal_stage AS ENUM (
  'prospect',
  'booked_demo',
  'follow_up_demo',
  'contract_signing',
  'closed_won',
  'closed_lost'
);
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE task_status AS ENUM ('open', 'in_progress', 'done');
CREATE TYPE lead_status AS ENUM ('new', 'contacted', 'qualified', 'converted', 'lost');
CREATE TYPE deal_contact_role AS ENUM (
  'signer',
  'point_person',
  'influencer',
  'contact_4',
  'contact_5',
  'contact_6',
  'contact_7'
);

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'agent',
  status user_status NOT NULL DEFAULT 'active',
  licensed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  state TEXT,
  employee_size TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  email TEXT,
  phone TEXT,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  assigned_agent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  stage deal_stage NOT NULL DEFAULT 'prospect',
  notes TEXT,
  next_step TEXT,
  next_step_due DATE,
  last_contacted DATE,
  barriers TEXT,
  ideal_close_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE deal_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  role deal_contact_role NOT NULL,
  UNIQUE (deal_id, role)
);

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description TEXT NOT NULL,
  assigned_to UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  due_date DATE,
  priority task_priority NOT NULL DEFAULT 'medium',
  status task_status NOT NULL DEFAULT 'open',
  notes TEXT,
  deal_id UUID REFERENCES deals(id) ON DELETE SET NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  agent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES deals(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  organization_name TEXT,
  state TEXT,
  source TEXT,
  status lead_status NOT NULL DEFAULT 'new',
  notes TEXT,
  assigned_agent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  converted_deal_id UUID REFERENCES deals(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE system_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  backup_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO system_settings (id) VALUES (1);

CREATE TABLE activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  action TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deals_agent ON deals(assigned_agent_id);
CREATE INDEX idx_deals_stage ON deals(stage);
CREATE INDEX idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX idx_tasks_due ON tasks(due_date);
CREATE INDEX idx_leads_agent ON leads(assigned_agent_id);
CREATE INDEX idx_calendar_agent ON calendar_events(agent_id);
CREATE INDEX idx_contacts_org ON contacts(organization_id);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER organizations_updated_at BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER contacts_updated_at BEFORE UPDATE ON contacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER deals_updated_at BEFORE UPDATE ON deals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER calendar_events_updated_at BEFORE UPDATE ON calendar_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER leads_updated_at BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.maintenance_blocks_access()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM system_settings WHERE id = 1 AND maintenance_mode = true
  ) AND NOT public.is_admin();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select ON profiles FOR SELECT TO authenticated
  USING (public.is_admin() OR id = auth.uid() OR status = 'active');
CREATE POLICY profiles_update_self ON profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY profiles_admin_all ON profiles FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY orgs_select ON organizations FOR SELECT TO authenticated
  USING (NOT public.maintenance_blocks_access());
CREATE POLICY orgs_insert ON organizations FOR INSERT TO authenticated
  WITH CHECK (NOT public.maintenance_blocks_access());
CREATE POLICY orgs_update ON organizations FOR UPDATE TO authenticated
  USING (NOT public.maintenance_blocks_access()) WITH CHECK (NOT public.maintenance_blocks_access());
CREATE POLICY orgs_delete ON organizations FOR DELETE TO authenticated
  USING (public.is_admin() AND NOT public.maintenance_blocks_access());

CREATE POLICY contacts_select ON contacts FOR SELECT TO authenticated
  USING (NOT public.maintenance_blocks_access());
CREATE POLICY contacts_insert ON contacts FOR INSERT TO authenticated
  WITH CHECK (NOT public.maintenance_blocks_access());
CREATE POLICY contacts_update ON contacts FOR UPDATE TO authenticated
  USING (NOT public.maintenance_blocks_access()) WITH CHECK (NOT public.maintenance_blocks_access());
CREATE POLICY contacts_delete ON contacts FOR DELETE TO authenticated
  USING (NOT public.maintenance_blocks_access());

CREATE POLICY deals_select ON deals FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_agent_id = auth.uid())
  );
CREATE POLICY deals_insert ON deals FOR INSERT TO authenticated
  WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_agent_id = auth.uid())
  );
CREATE POLICY deals_update ON deals FOR UPDATE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_agent_id = auth.uid())
  ) WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_agent_id = auth.uid())
  );
CREATE POLICY deals_delete ON deals FOR DELETE TO authenticated
  USING (public.is_admin() AND NOT public.maintenance_blocks_access());

CREATE POLICY deal_contacts_select ON deal_contacts FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND EXISTS (
      SELECT 1 FROM deals d
      WHERE d.id = deal_id
      AND (public.is_admin() OR d.assigned_agent_id = auth.uid())
    )
  );
CREATE POLICY deal_contacts_write ON deal_contacts FOR ALL TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND EXISTS (
      SELECT 1 FROM deals d
      WHERE d.id = deal_id
      AND (public.is_admin() OR d.assigned_agent_id = auth.uid())
    )
  ) WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND EXISTS (
      SELECT 1 FROM deals d
      WHERE d.id = deal_id
      AND (public.is_admin() OR d.assigned_agent_id = auth.uid())
    )
  );

CREATE POLICY tasks_select ON tasks FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_to = auth.uid())
  );
CREATE POLICY tasks_insert ON tasks FOR INSERT TO authenticated
  WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_to = auth.uid())
  );
CREATE POLICY tasks_update ON tasks FOR UPDATE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_to = auth.uid())
  ) WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_to = auth.uid())
  );
CREATE POLICY tasks_delete ON tasks FOR DELETE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_to = auth.uid())
  );

CREATE POLICY calendar_select ON calendar_events FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR agent_id = auth.uid())
  );
CREATE POLICY calendar_write ON calendar_events FOR ALL TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR agent_id = auth.uid())
  ) WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR agent_id = auth.uid())
  );

CREATE POLICY leads_select ON leads FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_agent_id = auth.uid())
  );
CREATE POLICY leads_write ON leads FOR ALL TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_agent_id = auth.uid())
  ) WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR assigned_agent_id = auth.uid())
  );

CREATE POLICY settings_select ON system_settings FOR SELECT TO authenticated
  USING (true);
CREATE POLICY settings_update ON system_settings FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY activity_select ON activity_log FOR SELECT TO authenticated
  USING (public.is_admin() OR user_id = auth.uid());
CREATE POLICY activity_insert ON activity_log FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
