"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ListTodo, FileText } from "lucide-react";
import { createEventNote, deleteEventNote } from "@/lib/actions/notes";
import { createTask } from "@/lib/actions/tasks";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { EventNote } from "@/types/database";
import { formatDate } from "@/lib/utils";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

const RECAP_TEMPLATE = `Attendees:
Discussed:
Decisions:
Next steps:`;

export function EventNotes({
  eventId,
  notes,
  currentUserId,
  isAdmin,
}: {
  eventId: string;
  notes: EventNote[];
  currentUserId: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [taskNoteId, setTaskNoteId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    const result = await createEventNote(eventId, body);
    if (result.error) toast.error(result.error);
    else {
      setBody("");
      toast.success("Note added");
      router.refresh();
    }
    setLoading(false);
  }

  async function handleDelete(noteId: string) {
    setLoading(true);
    const result = await deleteEventNote(noteId);
    if (result.error) toast.error(result.error);
    else toast.success("Note deleted");
    setConfirmDeleteId(null);
    setLoading(false);
    router.refresh();
  }

  async function handleCreateTask(note: EventNote) {
    setTaskNoteId(note.id);
    const result = await createTask({
      description: note.body.slice(0, 200),
      assigned_to: currentUserId,
      priority: "medium",
      status: "open",
    });
    setTaskNoteId(null);
    if (result.error) toast.error(result.error);
    else toast.success("Task created");
  }

  return (
    <div className="space-y-3">
      {notes.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No notes yet — add agenda items or a recap.
        </p>
      ) : (
        <ul className="space-y-2">
          {notes.map((note) => {
            const canDelete = note.author_id === currentUserId || isAdmin;
            return (
              <li
                key={note.id}
                className="rounded-lg border border-border bg-muted/30 p-2.5"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {note.author
                      ? `${note.author.first_name} ${note.author.last_name}`
                      : "Unknown"}
                    {" · "}
                    {formatDate(note.created_at)}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleCreateTask(note)}
                      disabled={taskNoteId === note.id}
                      className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-brand-teal hover:bg-brand-teal/10 disabled:opacity-50"
                      title="Create task from this note"
                    >
                      <ListTodo className="h-3 w-3" />
                      {taskNoteId === note.id ? "..." : "Task"}
                    </button>
                    {canDelete && (
                      <button
                        onClick={() =>
                          setConfirmDeleteId(
                            confirmDeleteId === note.id ? null : note.id
                          )
                        }
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-red-400"
                        aria-label="Delete note"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="whitespace-pre-wrap text-sm">{note.body}</p>
                {confirmDeleteId === note.id && (
                  <div className="mt-1.5 flex items-center gap-2 rounded-md bg-red-950/40 px-2 py-1 text-xs">
                    <span className="text-red-300">Delete?</span>
                    <button
                      onClick={() => handleDelete(note.id)}
                      disabled={loading}
                      className="font-semibold text-red-300 hover:underline"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-muted-foreground hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={handleAdd} className="space-y-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          placeholder="Add agenda item or recap..."
          className="min-h-0 flex-1 resize-none text-sm"
        />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setBody((b) => (b ? `${b}\n\n${RECAP_TEMPLATE}` : RECAP_TEMPLATE))}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-brand-teal"
          >
            <FileText className="h-3.5 w-3.5" />
            Recap template
          </button>
          <Button
            type="submit"
            size="sm"
            disabled={loading || !body.trim()}
          >
            Add
          </Button>
        </div>
      </form>
    </div>
  );
}
