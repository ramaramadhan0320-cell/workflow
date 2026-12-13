import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PaymentManagementPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const slips = await prisma.slipGaji
    .findMany({ orderBy: { created_at: "desc" }, take: 50 })
    .catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Payment Management">
      <Card>
        <CardHeader>
          <CardTitle>Daftar Slip Gaji ({slips.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y text-sm">
          {slips.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-2">
              <span>{s.filename} (User #{s.user_id})</span>
              <span className="rounded bg-muted px-2 py-0.5 text-xs">{s.status}</span>
            </div>
          ))}
          {slips.length === 0 && <p className="py-4 text-muted-foreground">Belum ada slip gaji.</p>}
        </CardContent>
      </Card>
    </AppShell>
  );
}
