import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";
import { getJakartaDate } from "@/lib/date";
import { calculateDailyBalance } from "@/lib/report-calc";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const today = getJakartaDate();

  const [modalRow, reports, totalEmployees, attendanceToday] = await Promise.all([
    prisma.dailyModal.findUnique({ where: { tanggal: today } }).catch(() => null),
    prisma.report.findMany({ where: { tanggal_transaksi: today }, orderBy: { id: "desc" } }).catch(() => []),
    prisma.user.count({ where: { deleted_at: null } }).catch(() => 0),
    prisma.kehadiran.findMany({ where: { tanggal: today } }).catch(() => []),
  ]);

  const summary = calculateDailyBalance(Number(modalRow?.modal_awal ?? 0), reports);
  const hadir = attendanceToday.filter((a) => a.status.toLowerCase() === "hadir").length;
  const sakitIzin = attendanceToday.filter((a) => ["sakit", "izin"].includes(a.status.toLowerCase())).length;
  const belumAbsen = Math.max(0, totalEmployees - hadir - sakitIzin);

  return NextResponse.json({
    status: 200,
    data: {
      date: today.toISOString().slice(0, 10),
      modal_awal: summary.modalAwal,
      total_masuk: summary.totalMasuk,
      total_keluar: summary.totalKeluar,
      balance: summary.balance,
      manpower: {
        total: totalEmployees,
        present: hadir,
        sick_or_leave: sakitIzin,
        not_checked_in: belumAbsen,
      },
      reports,
    },
  });
}
