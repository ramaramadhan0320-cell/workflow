import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { TaskCrudClient } from "./task-crud-client";

export default async function DetailTasksPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const tasks = await prisma.task.findMany({ orderBy: { id: "desc" }, take: 50 }).catch(() => []);
  const serialized = tasks.map((t) => ({
    id: t.id,
    task_name: t.task_name,
    consumer: t.consumer,
    status: String(t.status),
    date_entry: t.date_entry ? t.date_entry.toISOString().slice(0, 10) : null,
    image_key: t.image_key,
  }));

  return (
    <AppShell username={auth.username} role={auth.role} title="Task Management" subtitle={`${tasks.length} records`}>
      <TaskCrudClient initialTasks={serialized} isAdmin={isAdmin(auth)} />
    </AppShell>
  );
}
