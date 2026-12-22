import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";
import { getJakartaDate } from "@/lib/date";

const ALLOWED_STATUS = new Set(["hadir", "izin", "sakit"]);

function jakartaTime(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const status = String(body.status || "hadir");
  if (!ALLOWED_STATUS.has(status)) {
    return NextResponse.json({ status: 400, message: "Status harus hadir, izin, atau sakit" }, { status: 400 });
  }

  const today = getJakartaDate();
  const userId = Number(auth.sub);

  const existing = await prisma.kehadiran.findUnique({
    where: { user_id_tanggal: { user_id: userId, tanggal: today } },
  });
  if (existing) {
    return NextResponse.json(
      {
        status: 409,
        message: `Anda sudah absen hari ini (${existing.status}${existing.jam_masuk ? ` pukul ${existing.jam_masuk}` : ""})`,
        data: existing,
      },
      { status: 409 }
    );
  }

  const jamMasuk = status === "hadir" ? jakartaTime() : null;
  const record = await prisma.kehadiran.create({
    data: { user_id: userId, tanggal: today, status, jam_masuk: jamMasuk, metode: "manual" },
  });

  return NextResponse.json(
    {
      status: 201,
      message: `Absensi ${status} tercatat${jamMasuk ? ` pukul ${jamMasuk}` : ""}`,
      data: record,
    },
    { status: 201 }
  );
}
