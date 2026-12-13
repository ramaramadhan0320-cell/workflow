import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  if (!body.device_name || !body.device_ip) {
    return NextResponse.json({ status: 400, message: "device_name & device_ip wajib" }, { status: 400 });
  }

  const device = await prisma.iotDevice.create({
    data: {
      device_name: String(body.device_name),
      device_ip: String(body.device_ip),
      device_port: body.device_port ? Number(body.device_port) : 80,
      stream_path: body.stream_path ? String(body.stream_path) : null,
      location: body.location ? String(body.location) : null,
      status: "online",
      last_seen: new Date(),
    },
  });

  return NextResponse.json({ status: 201, data: device }, { status: 201 });
}
