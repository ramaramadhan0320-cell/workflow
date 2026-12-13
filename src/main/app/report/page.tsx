import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function ReportPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const reports = await prisma.report.findMany({ orderBy: { id: "desc" }, take: 50 }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Financial Report" subtitle={`${reports.length} transactions`}>
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Ledger Transaksi</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Transaksi</th>
                <th className="px-5 py-3">Tipe</th>
                <th className="px-5 py-3 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {reports.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-slate-900">{r.nama_transaksi}</td>
                  <td className="px-5 py-3"><StatusBadge status={r.tipe_transaksi} /></td>
                  <td className="px-5 py-3 text-right font-mono font-medium">
                    Rp {Number(r.harga_masuk || r.harga || 0).toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-10 text-center text-slate-500">Belum ada transaksi.</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
