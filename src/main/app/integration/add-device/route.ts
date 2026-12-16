import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const deviceName = String(body.device_name || "").trim();
  const deviceIp = String(body.device_ip || "").trim();
  const category = body.category === "umum" ? "umum" : "sistem";
  const systemType =
    category === "sistem" && ["absensi_rfid", "stok_warna"].includes(String(body.system_type))
      ? String(body.system_type)
      : "none";

  if (!deviceName || !deviceIp) {
    return NextResponse.json({ status: 400, message: "device_name & device_ip wajib" }, { status: 400 });
  }

  const device = await prisma.iotDevice.create({
    data: {
      device_name: deviceName,
      category,
      system_type: systemType,
      publish_url: body.publish_url ? String(body.publish_url).trim() : null,
      device_ip: deviceIp,
      device_port: body.device_port ? Number(body.device_port) : 80,
      location: body.location ? String(body.location).trim() : null,
      api_token: category === "sistem" ? crypto.randomBytes(16).toString("hex") : null,
      status: "offline",
    },
  });

  return NextResponse.json({ status: 201, data: device }, { status: 201 });
}
