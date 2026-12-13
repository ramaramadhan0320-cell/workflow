import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { calculateNetSalary } from "@/lib/salary";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SendSlipClient } from "./send-slip-client";

export default async function PaymentPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const userId = Number(auth.sub);
  const [user, bonuses, cashbons] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }).catch(() => null),
    prisma.bonus.findMany({ where: { user_id: userId } }).catch(() => []),
    prisma.cashbon.findMany({ where: { user_id: userId } }).catch(() => []),
  ]);

  const summary = calculateNetSalary(
    Number(user?.gaji_total ?? 0),
    bonuses.map((b) => Number(b.nominal)),
    cashbons.map((c) => Number(c.nominal))
  );

  return (
    <AppShell username={auth.username} role={auth.role} title="Payroll & Slip Gaji">
      <div className="space-y-6">
        <SendSlipClient />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Gaji Pokok</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">Rp {summary.base.toLocaleString("id-ID")}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Bonus</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">Rp {summary.totalBonus.toLocaleString("id-ID")}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Cashbon</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">Rp {summary.totalCashbon.toLocaleString("id-ID")}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Gaji Bersih</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">Rp {summary.net.toLocaleString("id-ID")}</p></CardContent>
        </Card>
        </div>
      </div>
    </AppShell>
  );
}
