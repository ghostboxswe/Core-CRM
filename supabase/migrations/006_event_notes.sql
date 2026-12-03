-- Event notes: meeting notes/recaps attached to calendar events

CREATE TABLE event_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES calendar_events(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX event_notes_event_id_idx ON event_notes(event_id, created_at);

ALTER TABLE event_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY event_notes_select ON event_notes FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND EXISTS (
      SELECT 1 FROM calendar_events e
      WHERE e.id = event_id
        AND (public.is_admin() OR e.agent_id = auth.uid())
    )
  );

CREATE POLICY event_notes_insert ON event_notes FOR INSERT TO authenticated
  WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM calendar_events e
      WHERE e.id = event_id
        AND (public.is_admin() OR e.agent_id = auth.uid())
    )
  );

CREATE POLICY event_notes_update ON event_notes FOR UPDATE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
    AND EXISTS (
      SELECT 1 FROM calendar_events e
      WHERE e.id = event_id
        AND (public.is_admin() OR e.agent_id = auth.uid())
    )
  ) WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
  );

CREATE POLICY event_notes_delete ON event_notes FOR DELETE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
    AND EXISTS (
      SELECT 1 FROM calendar_events e
      WHERE e.id = event_id
        AND (public.is_admin() OR e.agent_id = auth.uid())
    )
  );
