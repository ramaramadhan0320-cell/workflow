import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { getJakartaDate } from "@/lib/date";
import { calculateDailyBalance } from "@/lib/report-calc";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReportCrudClient } from "./report-crud-client";

export default async function ReportPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const today = getJakartaDate();
  const dateLabel = today.toISOString().slice(0, 10);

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

  return (
    <AppShell username={auth.username} role={auth.role} title="Financial Report (Harian)" subtitle={dateLabel}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
          <p className="text-slate-600">
            Manpower ({dateLabel}): <strong>{totalEmployees}</strong> Total ·{" "}
            <span className="text-emerald-700 font-medium">{hadir} Hadir</span> ·{" "}
            <span className="text-amber-700 font-medium">{sakitIzin} Sakit/Izin</span> ·{" "}
            <span className="text-slate-500">{belumAbsen} Belum Absen</span>
          </p>
          <a href={`/report/export?date=${dateLabel}`}>
            <Button size="sm" variant="outline" className="gap-1.5">
              <Download className="h-4 w-4" /> Download Laporan (.xlsx)
            </Button>
          </a>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-500">Modal Awal</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">Rp {summary.modalAwal.toLocaleString("id-ID")}</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-500">Uang Masuk</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold text-emerald-700">+ Rp {summary.totalMasuk.toLocaleString("id-ID")}</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-500">Uang Keluar</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold text-red-700">- Rp {summary.totalKeluar.toLocaleString("id-ID")}</p></CardContent>
          </Card>
          <Card className="border-slate-900 bg-slate-900 text-white">
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-300">Balance Hari Ini</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">Rp {summary.balance.toLocaleString("id-ID")}</p></CardContent>
          </Card>
        </div>

        <ReportCrudClient
          initialReports={reports.map((r) => ({
            id: r.id,
            nama_transaksi: `${r.nama_transaksi} [${r.source_type}]`,
            tipe_transaksi: r.tipe_transaksi,
            nominal: Number(r.harga_masuk || r.harga || 0),
          }))}
        />
      </div>
    </AppShell>
  );
}
