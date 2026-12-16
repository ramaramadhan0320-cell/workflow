import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { AddIotDeviceClient } from "./add-device-client";

export default async function IntegrationPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const devices = await prisma.iotDevice.findMany({ orderBy: { id: "asc" } }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Manajemen IoT" subtitle={`${devices.length} devices`}>
      <AddIotDeviceClient
        initialDevices={devices.map((d) => ({
          id: d.id,
          device_name: d.device_name,
          category: d.category,
          system_type: d.system_type,
          publish_url: d.publish_url,
          device_ip: d.device_ip,
          device_port: d.device_port,
          api_token: d.api_token,
          status: d.status,
        }))}
      />
    </AppShell>
  );
}
