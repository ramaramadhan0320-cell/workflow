import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const gatewayUrl = process.env.IOT_GATEWAY_URL?.replace(/\/+$/, "");
  const gatewayToken = process.env.IOT_GATEWAY_TOKEN;
  if (!gatewayUrl || !gatewayToken) {
    return NextResponse.json(
      { status: 503, message: "IOT_GATEWAY_URL dan IOT_GATEWAY_TOKEN belum dikonfigurasi" },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const deviceId = String(body.device_id || "").trim();
  const command = String(body.command || "").trim();
  if (!deviceId || !command) {
    return NextResponse.json({ status: 400, message: "device_id dan command wajib diisi" }, { status: 400 });
  }

  try {
    const res = await fetch(`${gatewayUrl}/command`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-GATEWAY-TOKEN": gatewayToken,
      },
      body: JSON.stringify({
        device_id: deviceId,
        command,
        params: body.params || {},
      }),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(
      { status: res.status, message: res.ok ? "Command diteruskan ke OpenWrt Gateway" : "Gateway error", data },
      { status: res.status }
    );
  } catch {
    return NextResponse.json({ status: 502, message: "Gagal terhubung ke OpenWrt Gateway" }, { status: 502 });
  }
}
