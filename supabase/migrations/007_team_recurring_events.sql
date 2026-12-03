-- Recurring events (series_id) and team-wide events (is_team_event)

ALTER TABLE calendar_events
  ADD COLUMN IF NOT EXISTS is_team_event BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS series_id UUID;

CREATE INDEX IF NOT EXISTS calendar_events_series_idx
  ON calendar_events(series_id) WHERE series_id IS NOT NULL;

-- Team events are visible to every authenticated user
DROP POLICY calendar_select ON calendar_events;
CREATE POLICY calendar_select ON calendar_events FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (public.is_admin() OR agent_id = auth.uid() OR is_team_event)
  );

-- Event notes follow the same visibility as their event
DROP POLICY event_notes_select ON event_notes;
CREATE POLICY event_notes_select ON event_notes FOR SELECT TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND EXISTS (
      SELECT 1 FROM calendar_events e
      WHERE e.id = event_id
        AND (public.is_admin() OR e.agent_id = auth.uid() OR e.is_team_event)
    )
  );

DROP POLICY event_notes_insert ON event_notes;
CREATE POLICY event_notes_insert ON event_notes FOR INSERT TO authenticated
  WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM calendar_events e
      WHERE e.id = event_id
        AND (public.is_admin() OR e.agent_id = auth.uid() OR e.is_team_event)
    )
  );

DROP POLICY event_notes_update ON event_notes;
CREATE POLICY event_notes_update ON event_notes FOR UPDATE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
    AND EXISTS (
      SELECT 1 FROM calendar_events e
      WHERE e.id = event_id
        AND (public.is_admin() OR e.agent_id = auth.uid() OR e.is_team_event)
    )
  ) WITH CHECK (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
  );

DROP POLICY event_notes_delete ON event_notes;
CREATE POLICY event_notes_delete ON event_notes FOR DELETE TO authenticated
  USING (
    NOT public.maintenance_blocks_access()
    AND (author_id = auth.uid() OR public.is_admin())
    AND EXISTS (
      SELECT 1 FROM calendar_events e
      WHERE e.id = event_id
        AND (public.is_admin() OR e.agent_id = auth.uid() OR e.is_team_event)
    )
  );
