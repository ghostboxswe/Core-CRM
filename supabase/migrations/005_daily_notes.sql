-- Daily notes: one journal entry per user per day

CREATE TABLE daily_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  note_date DATE NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, note_date)
);

ALTER TABLE daily_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY daily_notes_select ON daily_notes FOR SELECT TO authenticated
  USING (NOT public.maintenance_blocks_access() AND user_id = auth.uid());
CREATE POLICY daily_notes_insert ON daily_notes FOR INSERT TO authenticated
  WITH CHECK (NOT public.maintenance_blocks_access() AND user_id = auth.uid());
CREATE POLICY daily_notes_update ON daily_notes FOR UPDATE TO authenticated
  USING (NOT public.maintenance_blocks_access() AND user_id = auth.uid())
  WITH CHECK (NOT public.maintenance_blocks_access() AND user_id = auth.uid());
CREATE POLICY daily_notes_delete ON daily_notes FOR DELETE TO authenticated
  USING (NOT public.maintenance_blocks_access() AND user_id = auth.uid());
