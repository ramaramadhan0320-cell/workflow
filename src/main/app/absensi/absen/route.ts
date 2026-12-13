import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";
import { getJakartaDate } from "@/lib/date";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const status = String(body.status || "hadir");
  const today = getJakartaDate();
  const userId = Number(auth.sub);

  const record = await prisma.kehadiran.upsert({
    where: { user_id_tanggal: { user_id: userId, tanggal: today } },
    update: {},
    create: { user_id: userId, tanggal: today, status },
  });

  return NextResponse.json({ status: 200, message: "Absensi berhasil", data: record });
}
