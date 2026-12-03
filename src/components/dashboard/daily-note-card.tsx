"use client";

import { useEffect, useState } from "react";
import { getDailyNote, saveDailyNote } from "@/lib/actions/notes";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function DailyNoteCard() {
  const [date] = useState(todayLocal);
  const [body, setBody] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getDailyNote(date).then((result) => {
      if (cancelled) return;
      if (result.data) {
        setBody(result.data.body);
        setSavedAt(result.data.updated_at);
      }
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [date]);

  async function handleSave() {
    setSaving(true);
    const result = await saveDailyNote(date, body);
    if (result.error) toast.error(result.error);
    else {
      toast.success("Daily note saved");
      setSavedAt(new Date().toISOString());
    }
    setSaving(false);
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Daily Note</h2>
          <p className="text-xs text-muted-foreground">
            {new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
            {savedAt &&
              ` · saved ${new Date(savedAt).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              })}`}
          </p>
        </div>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={saving || !loaded}
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        disabled={!loaded}
        rows={4}
        placeholder="How did today go? Wins, lessons, plans for tomorrow..."
        className="resize-none"
      />
      {loaded && savedAt && !body.trim() && (
        <p className="mt-1 text-xs text-muted-foreground">
          Saving now will empty today&apos;s entry.
        </p>
      )}
    </div>
  );
}
