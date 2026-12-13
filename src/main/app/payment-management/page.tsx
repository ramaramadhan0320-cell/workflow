import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PaymentManagementPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const slips = await prisma.slipGaji
    .findMany({ orderBy: { created_at: "desc" }, take: 50 })
    .catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Payment Management" subtitle={`${slips.length} slips`}>
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Daftar Slip Gaji</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">File</th>
                <th className="px-5 py-3">User ID</th>
                <th className="px-5 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {slips.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-slate-900">{s.filename}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">#{s.user_id}</td>
                  <td className="px-5 py-3 text-right"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
              {slips.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-10 text-center text-slate-500">Belum ada slip gaji.</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </AppShell>
  );
}
