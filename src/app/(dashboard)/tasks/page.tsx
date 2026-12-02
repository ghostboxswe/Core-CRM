import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskForm } from "@/components/tasks/task-form";
import { formatDate } from "@/lib/utils";
import { TASK_STATUSES } from "@/types/database";

export default async function TasksPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const isAdmin = profile?.role === "admin";

  let query = supabase
    .from("tasks")
    .select("*, assignee:profiles!tasks_assigned_to_fkey(first_name, last_name)")
    .order("due_date", { ascending: true, nullsFirst: false });

  if (!isAdmin && profile) {
    query = query.eq("assigned_to", profile.id);
  }

  const [{ data: tasks }, { data: agents }] = await Promise.all([
    query,
    supabase
      .from("profiles")
      .select("id, first_name, last_name")
      .eq("status", "active"),
  ]);

  const openTasks = tasks?.filter((t) => t.status !== "done") ?? [];
  const doneTasks = tasks?.filter((t) => t.status === "done") ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Team To-Do</h1>
        <p className="text-sm text-muted-foreground">Track tasks and follow-ups</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add Task</CardTitle>
        </CardHeader>
        <CardContent>
          <TaskForm agents={agents ?? []} defaultAssignee={profile?.id} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Open Tasks ({openTasks.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {!openTasks.length ? (
              <p className="text-sm text-muted-foreground">No open tasks</p>
            ) : (
              <ul className="space-y-3">
                {openTasks.map((task) => (
                  <li
                    key={task.id}
                    className="rounded-lg border border-border p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{task.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {task.assignee?.first_name} {task.assignee?.last_name} · Due{" "}
                          {formatDate(task.due_date)}
                        </p>
                      </div>
                      <Badge variant="outline">{task.priority}</Badge>
                    </div>
                    <Badge className="mt-2">
                      {TASK_STATUSES.find((s) => s.value === task.status)?.label}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Completed ({doneTasks.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {!doneTasks.length ? (
              <p className="text-sm text-muted-foreground">No completed tasks</p>
            ) : (
              <ul className="space-y-2">
                {doneTasks.slice(0, 10).map((task) => (
                  <li key={task.id} className="text-sm text-muted-foreground line-through">
                    {task.description}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
