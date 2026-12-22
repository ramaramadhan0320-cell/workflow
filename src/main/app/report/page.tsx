import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { getJakartaDate } from "@/lib/date";
import { calculateDailyBalance } from "@/lib/report-calc";
import { AppShell } from "@/components/app-shell";
import { CollapsibleCard } from "@/components/collapsible-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReportCrudClient } from "./report-crud-client";

export default async function ReportPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const today = getJakartaDate();
  const dateLabel = today.toISOString().slice(0, 10);
  const year = today.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year + 1, 0, 1));

  const [modalRow, reports, totalEmployees, attendanceToday, yearReports] = await Promise.all([
    prisma.dailyModal.findUnique({ where: { tanggal: today } }).catch(() => null),
    prisma.report.findMany({ where: { tanggal_transaksi: today }, orderBy: { id: "desc" } }).catch(() => []),
    prisma.user.count({ where: { deleted_at: null } }).catch(() => 0),
    prisma.kehadiran.findMany({ where: { tanggal: today } }).catch(() => []),
    prisma.report
      .findMany({ where: { tanggal_transaksi: { gte: yearStart, lt: yearEnd } } })
      .catch(() => []),
  ]);

  const summary = calculateDailyBalance(Number(modalRow?.modal_awal ?? 0), reports);
  const hadir = attendanceToday.filter((a) => a.status.toLowerCase() === "hadir").length;
  const sakit = attendanceToday.filter((a) => a.status.toLowerCase() === "sakit").length;
  const izin = attendanceToday.filter((a) => a.status.toLowerCase() === "izin").length;
  const sakitIzin = sakit + izin;
  const belumAbsen = Math.max(0, totalEmployees - hadir - sakitIzin);
  const presentaseHadir = totalEmployees ? Math.round((hadir / totalEmployees) * 100) : 0;

  const bars = [
    { label: "Total Karyawan", value: totalEmployees, color: "bg-blue-500" },
    { label: "Hadir", value: hadir, color: "bg-emerald-500" },
    { label: "Sakit", value: sakit, color: "bg-amber-500" },
    { label: "Izin", value: izin, color: "bg-sky-500" },
    { label: "Alfa", value: belumAbsen, color: "bg-red-500" },
  ];
  const maxBar = Math.max(1, ...bars.map((b) => b.value));
  const tickCount = Math.min(maxBar, 5);
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => Math.round((maxBar * i) / tickCount)).reverse();

  const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthlyFinance = Array.from({ length: 12 }, (_, i) => ({ month: i, masuk: 0, keluar: 0 }));
  for (const r of yearReports) {
    if (!r.tanggal_transaksi) continue;
    const m = r.tanggal_transaksi.getUTCMonth();
    monthlyFinance[m].masuk += Number(r.harga_masuk || 0);
    monthlyFinance[m].keluar += Number(r.harga || 0);
  }
  const totalMasukYear = monthlyFinance.reduce((s, m) => s + m.masuk, 0);
  const totalKeluarYear = monthlyFinance.reduce((s, m) => s + m.keluar, 0);
  const maxFinance = Math.max(1, ...monthlyFinance.flatMap((m) => [m.masuk, m.keluar]));
  const financeTicks = Array.from({ length: 5 }, (_, i) => Math.round((maxFinance * i) / 4)).reverse();
  const compact = (n: number) => new Intl.NumberFormat("id-ID", { notation: "compact" }).format(n);

  return (
    <AppShell username={auth.username} role={auth.role} title="Financial Report (Harian)" subtitle={dateLabel}>
      <div className="space-y-6">
        <CollapsibleCard
          title={
            <>
              Manpower ({dateLabel}): <strong>{totalEmployees}</strong> Total ·{" "}
              <span className="font-medium text-emerald-700">{hadir} Hadir</span> ·{" "}
              <span className="font-medium text-amber-700">{sakit} Sakit</span> ·{" "}
              <span className="font-medium text-blue-700">{izin} Izin</span> ·{" "}
              <span className="font-normal text-slate-500">{belumAbsen} Belum Absen</span>
            </>
          }
        >
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Kehadiran Karyawan</p>
              <div className="mt-3 flex gap-2">
                <div
                  className="flex flex-col justify-between text-right text-[10px] leading-none text-slate-400"
                  style={{ height: 160 }}
                >
                  {ticks.map((n) => (
                    <span key={n}>{n}</span>
                  ))}
                </div>
                <div className="flex-1">
                  <div
                    className="flex items-end gap-2 border-b border-l border-slate-200 pl-2"
                    style={{ height: 160 }}
                  >
                    {bars.map((b) => (
                      <div key={b.label} className="flex flex-1 flex-col items-center justify-end gap-1">
                        <span className="text-[10px] font-semibold text-slate-700">{b.value}</span>
                        <div
                          className={`w-full max-w-12 rounded-t ${b.color}`}
                          style={{ height: Math.max(2, Math.round((b.value / maxBar) * 130)) }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 flex gap-2 pl-2">
                    {bars.map((b) => (
                      <span key={b.label} className="flex-1 text-center text-[10px] text-slate-500">
                        {b.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-600">
                Total: {totalEmployees} (admin+karyawan), Hadir: {hadir}, Sakit: {sakit}, Izin: {izin}, Alfa/absen:{" "}
                {belumAbsen}
              </p>
              <p className="text-xs text-slate-600">
                Presentase hadir: {presentaseHadir}% ({hadir}/{totalEmployees})
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Statistik Keuangan {year} (per bulan)
                </p>
                <div className="flex items-center gap-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm bg-emerald-500" /> Pemasukan
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm bg-red-500" /> Pengeluaran
                  </span>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <div
                  className="flex w-10 flex-col justify-between text-right text-[10px] leading-none text-slate-400"
                  style={{ height: 160 }}
                >
                  {financeTicks.map((n, i) => (
                    <span key={`${n}-${i}`}>{compact(n)}</span>
                  ))}
                </div>
                <div className="flex-1">
                  <div
                    className="flex items-end gap-1 border-b border-l border-slate-200 pl-2"
                    style={{ height: 160 }}
                  >
                    {monthlyFinance.map((m) => (
                      <div key={m.month} className="flex flex-1 items-end justify-center gap-0.5">
                        <div
                          className="w-1/2 max-w-4 rounded-t bg-emerald-500"
                          title={`${MONTH_LABELS[m.month]} pemasukan: Rp ${m.masuk.toLocaleString("id-ID")}`}
                          style={{ height: Math.max(2, Math.round((m.masuk / maxFinance) * 130)) }}
                        />
                        <div
                          className="w-1/2 max-w-4 rounded-t bg-red-500"
                          title={`${MONTH_LABELS[m.month]} pengeluaran: Rp ${m.keluar.toLocaleString("id-ID")}`}
                          style={{ height: Math.max(2, Math.round((m.keluar / maxFinance) * 130)) }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 flex gap-1 pl-2">
                    {MONTH_LABELS.map((label) => (
                      <span key={label} className="flex-1 text-center text-[9px] text-slate-500">
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Pemasukan setahun: Rp {totalMasukYear.toLocaleString("id-ID")} · Pengeluaran setahun: Rp{" "}
                {totalKeluarYear.toLocaleString("id-ID")} · Saldo: Rp{" "}
                {(totalMasukYear - totalKeluarYear).toLocaleString("id-ID")}
              </p>
            </div>

            <a href={`/report/export?date=${dateLabel}`} className="inline-block">
              <Button size="sm" variant="outline" className="gap-1.5">
                <Download className="h-4 w-4" /> Download Laporan (.xlsx)
              </Button>
            </a>
          </div>
        </CollapsibleCard>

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
