import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { getJakartaDate } from "@/lib/date";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const tanggal = body.tanggal ? new Date(`${String(body.tanggal).slice(0, 10)}T00:00:00.000Z`) : getJakartaDate();
  const modalAwal = Number(body.modal_awal ?? 0);

  const saved = await prisma.dailyModal.upsert({
    where: { tanggal },
    update: { modal_awal: modalAwal },
    create: { tanggal, modal_awal: modalAwal },
  });

  return NextResponse.json({ status: 200, message: "Modal awal diperbarui", data: saved });
}
