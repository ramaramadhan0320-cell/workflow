import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { PaymentMgmtClient } from "./payment-mgmt-client";

export default async function PaymentManagementPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const slips = await prisma.slipGaji
    .findMany({ orderBy: { created_at: "desc" }, take: 50 })
    .catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Payment Management" subtitle={`${slips.length} slips`}>
      <PaymentMgmtClient
        slips={slips.map((s) => ({
          id: s.id,
          user_id: s.user_id,
          filename: s.filename,
          storage_key: s.storage_key,
          status: s.status,
        }))}
      />
    </AppShell>
  );
}
