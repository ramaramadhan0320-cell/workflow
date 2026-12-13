import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const status = String(body.status || "hadir");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existing = await prisma.kehadiran.findFirst({
    where: { user_id: Number(auth.sub), tanggal: today },
  });

  if (existing) {
    return NextResponse.json({ status: 200, message: "Sudah absen hari ini", data: existing });
  }

  const created = await prisma.kehadiran.create({
    data: { user_id: Number(auth.sub), tanggal: today, status },
  });

  return NextResponse.json({ status: 201, message: "Absensi berhasil", data: created }, { status: 201 });
}
