"use server";

import { revalidatePath } from "next/cache";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { logActivity } from "@/lib/actions/shared";
import type { TaskPriority, TaskStatus } from "@/types/database";

export async function createTask(data: {
  description: string;
  assigned_to: string;
  due_date?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  notes?: string;
  deal_id?: string;
}) {
  const supabase = await createClient();
  const profile = await requireProfile();
  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      priority: "medium",
      status: "open",
      ...data,
      created_by: profile.id,
    })
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("task", task.id, "created");
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { data: task };
}

export async function updateTask(
  id: string,
  data: Partial<{
    description: string;
    assigned_to: string;
    due_date: string;
    priority: TaskPriority;
    status: TaskStatus;
    notes: string;
    deal_id: string;
  }>
) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update(data).eq("id", id);
  if (error) return { error: error.message };
  await logActivity("task", id, "updated", data);
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}
