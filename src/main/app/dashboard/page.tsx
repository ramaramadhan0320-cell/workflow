import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  const user = await getAuthFromRequest();
  if (!user) redirect("/login");

  let stats = { tasks: 0, users: 0, announcements: 0, devices: 0 };
  try {
    const [tasks, users, announcements, devices] = await Promise.all([
      prisma.task.count(),
      prisma.user.count({ where: { deleted_at: null } }),
      prisma.announcement.count(),
      prisma.iotDevice.count(),
    ]);
    stats = { tasks, users, announcements, devices };
  } catch {
    // DB may be offline during local UI preview
  }

  return (
    <AppShell username={user.username} role={user.role} title="Dashboard">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.tasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Users</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.users}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Announcements</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.announcements}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">IoT Devices</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.devices}</p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
