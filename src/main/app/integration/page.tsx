import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { AppShell } from "@/components/app-shell";
import { fetchGatewayDevices } from "@/app/api/v2/iot/gateway/devices/route";
import { GatewayDevicesClient } from "./gateway-devices-client";

export default async function IntegrationPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const discovery = await fetchGatewayDevices();

  return (
    <AppShell
      username={auth.username}
      role={auth.role}
      title="IoT Gateway Discovery"
      subtitle={discovery.online ? `${discovery.devices.length} devices` : "Gateway Offline"}
    >
      <GatewayDevicesClient
        online={discovery.online}
        error={discovery.error}
        devices={discovery.devices}
      />
    </AppShell>
  );
}
