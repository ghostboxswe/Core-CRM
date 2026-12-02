"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createTask, updateTask } from "@/lib/actions/tasks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TASK_PRIORITIES, TASK_STATUSES, type Task } from "@/types/database";
import { toast } from "sonner";

type Agent = { id: string; first_name: string; last_name: string };

export function TaskForm({
  task,
  agents,
  defaultAssignee,
}: {
  task?: Task;
  agents: Agent[];
  defaultAssignee?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [assignedTo, setAssignedTo] = useState(task?.assigned_to ?? defaultAssignee ?? "");
  const [priority, setPriority] = useState(task?.priority ?? "medium");
  const [status, setStatus] = useState(task?.status ?? "open");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const payload = {
      description: String(fd.get("description")),
      assigned_to: assignedTo,
      due_date: String(fd.get("due_date") || "") || undefined,
      priority: priority as Task["priority"],
      status: status as Task["status"],
      notes: String(fd.get("notes") || "") || undefined,
    };

    if (task) {
      const result = await updateTask(task.id, payload);
      if (result.error) toast.error(result.error);
      else {
        toast.success("Task updated");
        router.refresh();
      }
    } else {
      const result = await createTask(payload);
      if (result.error) toast.error(result.error);
      else {
        toast.success("Task created");
        router.refresh();
      }
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="description">Task Description</Label>
        <Input
          id="description"
          name="description"
          defaultValue={task?.description}
          required
          className="h-11"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Assigned To</Label>
          <Select value={assignedTo} onValueChange={(v) => v && setAssignedTo(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select agent" />
            </SelectTrigger>
            <SelectContent>
              {agents.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.first_name} {a.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="due_date">Due Date</Label>
          <Input
            id="due_date"
            name="due_date"
            type="date"
            defaultValue={task?.due_date ?? ""}
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Priority</Label>
          <Select value={priority} onValueChange={(v) => v && setPriority(v as Task["priority"])}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TASK_PRIORITIES.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={status} onValueChange={(v) => v && setStatus(v as Task["status"])}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TASK_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" defaultValue={task?.notes ?? ""} rows={2} />
      </div>
      <Button type="submit" disabled={loading} className="h-11">
        {loading ? "Saving..." : task ? "Update Task" : "Add Task"}
      </Button>
    </form>
  );
}
