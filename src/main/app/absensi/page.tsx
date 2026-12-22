import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { materializeAlfa } from "@/lib/attendance";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getJakartaDate } from "@/lib/date";
import { AbsenActionClient } from "./absen-action-client";
import { DeleteAttendanceButton } from "./delete-attendance-button";

export default async function AbsensiPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  await materializeAlfa(Number(auth.sub));

  const records = await prisma.kehadiran
    .findMany({ where: { user_id: Number(auth.sub) }, orderBy: { tanggal: "desc" }, take: 30 })
    .catch(() => []);

  const todayRecord = await prisma.kehadiran
    .findUnique({
      where: { user_id_tanggal: { user_id: Number(auth.sub), tanggal: getJakartaDate() } },
    })
    .catch(() => null);

  const me = await prisma.user
    .findUnique({
      where: { id: Number(auth.sub) },
      select: {
        username: true,
        email: true,
        alamat: true,
        pendidikan_terakhir: true,
        tempat_lahir: true,
        tanggal_lahir: true,
        tahun_mulai_bekerja: true,
        avatar_key: true,
        profile: true,
      },
    })
    .catch(() => null);

  return (
    <AppShell username={auth.username} role={auth.role} title="Attendance" subtitle={`${records.length} logs`}>
      <div className="space-y-6">
        <AbsenActionClient
          today={todayRecord ? { status: todayRecord.status, jamMasuk: todayRecord.jam_masuk } : null}
          profile={{
            id: Number(auth.sub),
            username: me?.username ?? auth.username,
            email: me?.email ?? null,
            alamat: me?.alamat ?? null,
            pendidikan_terakhir: me?.pendidikan_terakhir ?? null,
            tempat_lahir: me?.tempat_lahir ?? null,
            tanggal_lahir: me?.tanggal_lahir ? me.tanggal_lahir.toISOString().slice(0, 10) : null,
            tahun_mulai_bekerja: me?.tahun_mulai_bekerja ?? null,
            photo_key: me?.avatar_key || me?.profile || null,
          }}
        />
        <Card className="gap-0 border-slate-200 py-0">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Riwayat Kehadiran</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-slate-900">
                    {r.tanggal.toISOString().slice(0, 10)}
                    {r.jam_masuk ? <span className="ml-2 font-mono text-xs text-slate-500">{r.jam_masuk}</span> : null}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <StatusBadge status={r.status} />
                      <DeleteAttendanceButton id={r.id} />
                    </div>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-5 py-10 text-center text-slate-500">Belum ada data kehadiran.</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
      </div>
    </AppShell>
  );
}
