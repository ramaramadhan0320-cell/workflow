import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DetailTasksPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const tasks = await prisma.task.findMany({ orderBy: { id: "desc" }, take: 50 }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Tasks">
      <Card>
        <CardHeader>
          <CardTitle>Daftar Task ({tasks.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y text-sm">
          {tasks.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-medium">{t.task_name}</p>
                <p className="text-xs text-muted-foreground">{t.consumer ?? "-"}</p>
              </div>
              <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">{t.status}</span>
            </div>
          ))}
          {tasks.length === 0 && <p className="py-4 text-muted-foreground">Belum ada task.</p>}
        </CardContent>
      </Card>
    </AppShell>
  );
}
