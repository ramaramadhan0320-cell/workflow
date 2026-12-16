import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function verifyIotDeviceToken(req: NextRequest) {
  const token = req.headers.get("x-iot-token")?.trim();
  if (!token) return null;
  return prisma.iotDevice.findUnique({ where: { api_token: token } });
}
