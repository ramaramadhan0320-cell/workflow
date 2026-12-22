import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, unauthorized } from "@/lib/request-auth";
import { sanitizeUser } from "@/lib/auth";
import { handlePrismaError } from "@/lib/prisma-error";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const body = await req.json().catch(() => ({}));

  const username = body.username !== undefined ? String(body.username).trim() : undefined;
  if (username !== undefined && !username) {
    return NextResponse.json({ status: 400, message: "Nama wajib diisi" }, { status: 400 });
  }

  let tanggalLahir: Date | null | undefined;
  if (body.tanggal_lahir !== undefined) {
    if (!body.tanggal_lahir) {
      tanggalLahir = null;
    } else {
      tanggalLahir = new Date(String(body.tanggal_lahir));
      if (Number.isNaN(tanggalLahir.getTime())) {
        return NextResponse.json({ status: 400, message: "Tanggal lahir tidak valid" }, { status: 400 });
      }
    }
  }

  try {
    const updated = await prisma.user.update({
      where: { id: Number(auth.sub) },
      data: {
        username,
        alamat: body.alamat !== undefined ? String(body.alamat) : undefined,
        tempat_lahir: body.tempat_lahir !== undefined ? String(body.tempat_lahir) : undefined,
        tanggal_lahir: tanggalLahir,
        pendidikan_terakhir:
          body.pendidikan_terakhir !== undefined ? String(body.pendidikan_terakhir) : undefined,
        tahun_mulai_bekerja:
          body.tahun_mulai_bekerja !== undefined ? String(body.tahun_mulai_bekerja) : undefined,
        email: body.email !== undefined ? String(body.email).trim() || null : undefined,
        bank_tujuan: body.bank_tujuan !== undefined ? String(body.bank_tujuan) : undefined,
        nomor_rekening: body.nomor_rekening !== undefined ? String(body.nomor_rekening) : undefined,
      },
    });

    return NextResponse.json({
      status: 200,
      message: "Profile updated",
      data: sanitizeUser(updated),
    });
  } catch (err) {
    return handlePrismaError(err);
  }
}
