-- Deal notes: shared, threaded notes on deals (replaces appended-text notes)

CREATE TABLE deal_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX deal_notes_deal_id_idx ON deal_notes(deal_id, created_at);

ALTER TABLE deal_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY deal_notes_select ON deal_notes FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND EXISTS (
      SELECT 1 FROM deals d
      WHERE d.id = deal_id
        AND (public.is_admin() OR d.assigned_agent_id = auth.uid())
    )
  );

CREATE POLICY deal_notes_insert ON deal_notes FOR INSERT TO authenticated
  WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM deals d
      WHERE d.id = deal_id
        AND (public.is_admin() OR d.assigned_agent_id = auth.uid())
    )
  );

CREATE POLICY deal_notes_update ON deal_notes FOR UPDATE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
    AND EXISTS (
      SELECT 1 FROM deals d
      WHERE d.id = deal_id
        AND (public.is_admin() OR d.assigned_agent_id = auth.uid())
    )
  ) WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
  );

CREATE POLICY deal_notes_delete ON deal_notes FOR DELETE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
    AND EXISTS (
      SELECT 1 FROM deals d
      WHERE d.id = deal_id
        AND (public.is_admin() OR d.assigned_agent_id = auth.uid())
    )
  );
