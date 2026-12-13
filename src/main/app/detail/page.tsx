import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DetailTasksPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const tasks = await prisma.task.findMany({ orderBy: { id: "desc" }, take: 50 }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Task Management" subtitle={`${tasks.length} records`}>
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">All Tasks</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Task Name</th>
                <th className="px-5 py-3">Consumer</th>
                <th className="px-5 py-3">Entry Date</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">#{t.id}</td>
                  <td className="px-5 py-3 font-medium text-slate-900">{t.task_name}</td>
                  <td className="px-5 py-3 text-slate-600">{t.consumer ?? "-"}</td>
                  <td className="px-5 py-3 text-slate-600">{t.date_entry ? t.date_entry.toISOString().slice(0, 10) : "-"}</td>
                  <td className="px-5 py-3 text-right"><StatusBadge status={t.status} /></td>
                </tr>
              ))}
              {tasks.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">Belum ada data task.</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
