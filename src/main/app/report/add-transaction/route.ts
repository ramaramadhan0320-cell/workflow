import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forbidden, getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();
  if (!isAdmin(auth)) return forbidden();

  const body = await req.json().catch(() => ({}));
  const nama = String(body.nama_transaksi || "").trim();
  if (!nama) return NextResponse.json({ status: 400, message: "nama_transaksi wajib" }, { status: 400 });

  const created = await prisma.report.create({
    data: {
      user_id: Number(auth.sub),
      nama_transaksi: nama,
      harga: body.harga ? Number(body.harga) : 0,
      harga_masuk: body.harga_masuk ? Number(body.harga_masuk) : 0,
      tanggal_transaksi: body.tanggal_transaksi ? new Date(body.tanggal_transaksi) : new Date(),
      tipe_transaksi: body.tipe_transaksi ? String(body.tipe_transaksi) : "pengeluaran",
    },
  });

  return NextResponse.json({ status: 201, data: created }, { status: 201 });
}
