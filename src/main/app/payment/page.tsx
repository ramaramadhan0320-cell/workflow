import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { materializeAlfa } from "@/lib/attendance";
import { calculateMonthlyPayroll, getMonthEndPayoutDate } from "@/lib/salary";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SendSlipClient } from "./send-slip-client";

export default async function PaymentPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const userId = Number(auth.sub);
  await materializeAlfa(userId);
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 1));

  const [user, bonuses, cashbons, attendances] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }).catch(() => null),
    prisma.bonus.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }).catch(() => []),
    prisma.cashbon.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }).catch(() => []),
    prisma.kehadiran.findMany({ where: { user_id: userId, tanggal: { gte: monthStart, lt: monthEnd } } }).catch(() => []),
  ]);

  const sakitDays = attendances.filter((a) => a.status.toLowerCase() === "sakit").length;
  const izinDays = attendances.filter((a) => ["izin", "alfa"].includes(a.status.toLowerCase())).length;

  const summary = calculateMonthlyPayroll({
    baseSalary: Number(user?.gaji_total ?? 0),
    bonuses: bonuses.map((b) => Number(b.nominal)),
    cashbons: cashbons.map((c) => Number(c.nominal)),
    sakitDays,
    izinDays,
  });

  const payoutDate = getMonthEndPayoutDate(year, month).toISOString().slice(0, 10);

  return (
    <AppShell username={auth.username} role={auth.role} title="Payroll & Slip Gaji" subtitle={`Jadwal cair: ${payoutDate}`}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
          <div>
            <p className="font-medium text-slate-900">
              Rekening Pencairan: {user?.bank_tujuan || "-"} ({user?.nomor_rekening || "-"})
            </p>
            <p className="text-xs text-slate-500">
              Jadwal pencairan bulan ini: <strong>{payoutDate}</strong> · Sakit: {sakitDays} hr · Izin/Alfa: {izinDays} hr
            </p>
          </div>
          <SendSlipClient />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-500">Gaji Pokok</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">Rp {summary.base.toLocaleString("id-ID")}</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-500">Bonus (Bulan Ini)</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold text-emerald-700">+ Rp {summary.totalBonus.toLocaleString("id-ID")}</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-500">Cashbon</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold text-amber-700">- Rp {summary.totalCashbon.toLocaleString("id-ID")}</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-500">Pot. Kehadiran</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold text-red-700">- Rp {summary.attendanceDeduction.toLocaleString("id-ID")}</p></CardContent>
          </Card>
          <Card className="border-slate-900 bg-slate-900 text-white">
            <CardHeader className="pb-2"><CardTitle className="text-xs uppercase text-slate-300">Gaji Bersih (THP)</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">Rp {summary.net.toLocaleString("id-ID")}</p></CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
