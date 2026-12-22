import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forbidden, getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";
import { handlePrismaError } from "@/lib/prisma-error";

// TEMPORARY: hapus route ini (dan tombol di halaman Absensi) sebelum deploy produksi.
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const { id } = await params;
  const record = await prisma.kehadiran.findUnique({ where: { id: Number(id) } });
  if (!record) {
    return NextResponse.json({ status: 404, message: "Riwayat kehadiran tidak ditemukan" }, { status: 404 });
  }
  if (!isAdmin(auth) && record.user_id !== Number(auth.sub)) return forbidden();

  try {
    await prisma.kehadiran.delete({ where: { id: record.id } });
    return NextResponse.json({ status: 200, message: "Riwayat kehadiran dihapus" });
  } catch (err) {
    return handlePrismaError(err);
  }
}
