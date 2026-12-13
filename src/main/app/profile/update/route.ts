import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";
import { sanitizeUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const updated = await prisma.user.update({
    where: { id: Number(auth.sub) },
    data: {
      alamat: body.alamat ?? undefined,
      tempat_lahir: body.tempat_lahir ?? undefined,
      tanggal_lahir: body.tanggal_lahir ? new Date(body.tanggal_lahir) : undefined,
      pendidikan_terakhir: body.pendidikan_terakhir ?? undefined,
      tahun_mulai_bekerja: body.tahun_mulai_bekerja ?? undefined,
      email: body.email ?? undefined,
      bank_tujuan: body.bank_tujuan ?? undefined,
      nomor_rekening: body.nomor_rekening ?? undefined,
    },
  });

  return NextResponse.json({
    status: 200,
    message: "Profile updated",
    data: sanitizeUser(updated),
  });
}
