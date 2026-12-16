import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { getJakartaDate } from "@/lib/date";
import { calculateDailyBalance } from "@/lib/report-calc";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const dateParam = req.nextUrl.searchParams.get("date");
  const tanggal = dateParam ? new Date(`${dateParam.slice(0, 10)}T00:00:00.000Z`) : getJakartaDate();
  const dateLabel = tanggal.toISOString().slice(0, 10);

  const [modalRow, reports, totalEmployees, attendanceToday] = await Promise.all([
    prisma.dailyModal.findUnique({ where: { tanggal } }),
    prisma.report.findMany({ where: { tanggal_transaksi: tanggal }, orderBy: { id: "asc" } }),
    prisma.user.count({ where: { deleted_at: null } }),
    prisma.kehadiran.findMany({ where: { tanggal } }),
  ]);

  const summary = calculateDailyBalance(Number(modalRow?.modal_awal ?? 0), reports);
  const hadir = attendanceToday.filter((a) => a.status.toLowerCase() === "hadir").length;
  const sakitIzin = attendanceToday.filter((a) => ["sakit", "izin"].includes(a.status.toLowerCase())).length;
  const belumAbsen = Math.max(0, totalEmployees - hadir - sakitIzin);

  const txSheet = XLSX.utils.json_to_sheet(
    reports.map((r) => ({
      Tanggal: dateLabel,
      Transaksi: r.nama_transaksi,
      Sumber: r.source_type,
      Tipe: r.tipe_transaksi,
      "Uang Masuk": Number(r.harga_masuk || 0),
      "Uang Keluar": Number(r.harga || 0),
    }))
  );

  const summarySheet = XLSX.utils.json_to_sheet([
    { Metric: "Tanggal", Nilai: dateLabel },
    { Metric: "Modal Awal", Nilai: summary.modalAwal },
    { Metric: "Total Uang Masuk", Nilai: summary.totalMasuk },
    { Metric: "Total Uang Keluar", Nilai: summary.totalKeluar },
    { Metric: "Balance Akhir", Nilai: summary.balance },
    { Metric: "Total Karyawan", Nilai: totalEmployees },
    { Metric: "Sudah Hadir", Nilai: hadir },
    { Metric: "Sakit / Izin", Nilai: sakitIzin },
    { Metric: "Belum Absen", Nilai: belumAbsen },
  ]);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, summarySheet, "Ringkasan");
  XLSX.utils.book_append_sheet(wb, txSheet, "Transaksi");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="laporan-harian-${dateLabel}.xlsx"`,
    },
  });
}
