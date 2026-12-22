import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { TaskCrudClient } from "./task-crud-client";

export default async function DetailTasksPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const tasks = await prisma.task.findMany({ orderBy: { id: "desc" }, take: 50 }).catch(() => []);

  const taskIds = tasks.map((t) => t.id);
  const payments = taskIds.length
    ? await prisma.payment
        .findMany({ where: { task_id: { in: taskIds } }, orderBy: { id: "desc" } })
        .catch(() => [])
    : [];
  const latestPayment = new Map<number, (typeof payments)[number]>();
  for (const payment of payments) {
    if (payment.task_id != null && !latestPayment.has(payment.task_id)) {
      latestPayment.set(payment.task_id, payment);
    }
  }

  const serialized = tasks.map((t) => {
    const payment = latestPayment.get(t.id);
    return {
      id: t.id,
      task_name: t.task_name,
      consumer: t.consumer,
      status: String(t.status),
      date_entry: t.date_entry ? t.date_entry.toISOString().slice(0, 10) : null,
      image_key: t.image_key,
      payment: payment
        ? {
            id: payment.id,
            amount: Number(payment.amount ?? 0),
            method: payment.payment_method ?? "",
            status: payment.status ?? "unpaid",
            date: payment.payment_date ? payment.payment_date.toISOString().slice(0, 10) : null,
          }
        : null,
    };
  });

  return (
    <AppShell username={auth.username} role={auth.role} title="Task Management" subtitle={`${tasks.length} records`}>
      <TaskCrudClient initialTasks={serialized} isAdmin={isAdmin(auth)} />
    </AppShell>
  );
}
