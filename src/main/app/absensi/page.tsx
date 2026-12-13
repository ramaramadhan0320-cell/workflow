import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AbsensiPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const records = await prisma.kehadiran
    .findMany({ where: { user_id: Number(auth.sub) }, orderBy: { tanggal: "desc" }, take: 30 })
    .catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Absensi">
      <Card>
        <CardHeader>
          <CardTitle>Riwayat Kehadiran</CardTitle>
        </CardHeader>
        <CardContent className="divide-y text-sm">
          {records.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2">
              <span>{r.tanggal.toISOString().slice(0, 10)}</span>
              <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">{r.status}</span>
            </div>
          ))}
          {records.length === 0 && <p className="py-4 text-muted-foreground">Belum ada data kehadiran.</p>}
        </CardContent>
      </Card>
    </AppShell>
  );
}
