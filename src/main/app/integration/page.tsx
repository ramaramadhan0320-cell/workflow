import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddIotDeviceClient } from "./add-device-client";

export default async function IntegrationPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const [devices, logs] = await Promise.all([
    prisma.iotDevice.findMany({ orderBy: { id: "asc" } }).catch(() => []),
    prisma.attendanceLog.findMany({ orderBy: { scan_time: "desc" }, take: 20 }).catch(() => []),
  ]);

  return (
    <AppShell username={auth.username} role={auth.role} title="IoT Scanner Integration">
      <div className="space-y-6">
        <AddIotDeviceClient />
        <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>IoT Devices ({devices.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y text-sm">
            {devices.map((d) => (
              <div key={d.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium">{d.device_name}</p>
                  <p className="text-xs text-muted-foreground">{d.device_ip}:{d.device_port}</p>
                </div>
                <span className="rounded bg-muted px-2 py-0.5 text-xs">{d.status}</span>
              </div>
            ))}
            {devices.length === 0 && <p className="py-4 text-muted-foreground">Belum ada perangkat IoT.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent Scans ({logs.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y text-sm">
            {logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between py-2">
                <span>{l.username ?? "-"}</span>
                <span className="text-xs text-muted-foreground">{l.device_id} · {l.status}</span>
              </div>
            ))}
            {logs.length === 0 && <p className="py-4 text-muted-foreground">Belum ada log scan.</p>}
          </CardContent>
        </Card>
        </div>
      </div>
    </AppShell>
  );
}
