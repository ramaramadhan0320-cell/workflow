import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  const device = id ? await prisma.iotDevice.findUnique({ where: { id } }) : null;
  if (!device) return NextResponse.json({ status: 404, message: "Device tidak ditemukan" }, { status: 404 });

  const targetUrl = device.publish_url || `http://${device.device_ip}:${device.device_port || 80}`;
  let online = false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(targetUrl, { method: "HEAD", signal: controller.signal });
    clearTimeout(timer);
    online = res.status < 500;
  } catch {
    online = false;
  }

  const updated = await prisma.iotDevice.update({
    where: { id: device.id },
    data: { status: online ? "online" : "offline", last_seen: online ? new Date() : device.last_seen },
  });

  return NextResponse.json({ status: 200, data: updated });
}
