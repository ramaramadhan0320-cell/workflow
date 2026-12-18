import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export interface DiscoveredDevice {
  device_id: string;
  name: string;
  adapter: string;
  mode: "push" | "control";
  emits: string[];
  actions: Array<{ command: string; label: string }>;
}

export async function fetchGatewayDevices(): Promise<{
  online: boolean;
  devices: DiscoveredDevice[];
  error?: string;
}> {
  const gatewayUrl = process.env.IOT_GATEWAY_URL
    ?.trim()
    .replace(/^["']|["']$/g, "")
    .replace(/[/.]+$/, "");
  const gatewayToken = (process.env.IOT_GATEWAY_TOKEN || "").trim().replace(/^["']|["']$/g, "");
  if (!gatewayUrl) {
    return { online: false, devices: [], error: "IOT_GATEWAY_URL belum dikonfigurasi di .env" };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${gatewayUrl}/devices`, {
      headers: { "X-GATEWAY-TOKEN": gatewayToken },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) {
      return { online: false, devices: [], error: `Gateway HTTP ${res.status}` };
    }
    const json = await res.json().catch(() => ({}));
    return {
      online: true,
      devices: Array.isArray(json.devices) ? json.devices : [],
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "unknown error";
    return {
      online: false,
      devices: [],
      error: `OpenWrt Gateway tidak dapat dijangkau (${reason})`,
    };
  }
}

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const result = await fetchGatewayDevices();
  return NextResponse.json({ status: 200, ...result });
}
