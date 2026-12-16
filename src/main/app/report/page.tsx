import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { ReportCrudClient } from "./report-crud-client";

export default async function ReportPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const reports = await prisma.report.findMany({ orderBy: { id: "desc" }, take: 50 }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Financial Report" subtitle={`${reports.length} transactions`}>
      <ReportCrudClient
        initialReports={reports.map((r) => ({
          id: r.id,
          nama_transaksi: r.nama_transaksi,
          tipe_transaksi: r.tipe_transaksi,
          nominal: Number(r.harga_masuk || r.harga || 0),
        }))}
      />
    </AppShell>
  );
}
