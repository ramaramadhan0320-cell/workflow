import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function ReportPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const reports = await prisma.report.findMany({ orderBy: { id: "desc" }, take: 50 }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Report Transaksi">
      <Card>
        <CardHeader>
          <CardTitle>Transaksi ({reports.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y text-sm">
          {reports.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium">{r.nama_transaksi}</p>
                <p className="text-xs text-muted-foreground">{r.tipe_transaksi}</p>
              </div>
              <span>Rp {Number(r.harga_masuk || r.harga || 0).toLocaleString("id-ID")}</span>
            </div>
          ))}
          {reports.length === 0 && <p className="py-4 text-muted-foreground">Belum ada transaksi.</p>}
        </CardContent>
      </Card>
    </AppShell>
  );
}
