"use client";

import { useState } from "react";
import {
  createDealNote,
  deleteDealNote,
  updateDealNote,
} from "@/lib/actions/notes";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { DealNote } from "@/types/database";
import { formatDate } from "@/lib/utils";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export function DealNotes({
  dealId,
  notes,
  currentUserId,
  isAdmin,
}: {
  dealId: string;
  notes: DealNote[];
  currentUserId: string;
  isAdmin: boolean;
}) {
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    const result = await createDealNote(dealId, body);
    if (result.error) toast.error(result.error);
    else {
      setBody("");
      toast.success("Note added");
    }
    setLoading(false);
  }

  async function handleSaveEdit(noteId: string) {
    setLoading(true);
    const result = await updateDealNote(noteId, dealId, editBody);
    if (result.error) toast.error(result.error);
    else {
      setEditingId(null);
      toast.success("Note updated");
    }
    setLoading(false);
  }

  async function handleDelete(noteId: string) {
    setLoading(true);
    const result = await deleteDealNote(noteId, dealId);
    if (result.error) toast.error(result.error);
    else toast.success("Note deleted");
    setConfirmDeleteId(null);
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} className="space-y-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Add a note about this deal..."
          className="resize-none"
        />
        <Button type="submit" size="sm" disabled={loading || !body.trim()}>
          {loading ? "Saving..." : "Add note"}
        </Button>
      </form>

      {notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes yet</p>
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => {
            const canModify =
              note.author_id === currentUserId || isAdmin;
            const isEditing = editingId === note.id;
            return (
              <li
                key={note.id}
                className="rounded-lg border border-border bg-muted/30 p-3"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {note.author
                      ? `${note.author.first_name} ${note.author.last_name}`
                      : "Unknown"}
                    {" · "}
                    {formatDate(note.created_at)}
                    {note.updated_at !== note.created_at && " (edited)"}
                  </p>
                  {canModify && !isEditing && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setEditingId(note.id);
                          setEditBody(note.body);
                        }}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label="Edit note"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          setConfirmDeleteId(
                            confirmDeleteId === note.id ? null : note.id
                          )
                        }
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-red-400"
                        aria-label="Delete note"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                {isEditing ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      rows={3}
                      className="resize-none"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleSaveEdit(note.id)}
                        disabled={loading || !editBody.trim()}
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap text-sm">{note.body}</p>
                )}
                {confirmDeleteId === note.id && !isEditing && (
                  <div className="mt-2 flex items-center gap-2 rounded-md bg-red-950/40 px-2 py-1.5 text-xs">
                    <span className="text-red-300">Delete this note?</span>
                    <button
                      onClick={() => handleDelete(note.id)}
                      disabled={loading}
                      className="font-semibold text-red-300 hover:underline"
                    >
                      Yes, delete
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
    </div>
  );
}
