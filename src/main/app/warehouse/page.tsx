import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { WarehouseClient } from "./warehouse-client";

export default async function WarehousePage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const items = await prisma.warehouseItem.findMany({ orderBy: { id: "asc" } }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Stok Gudang" subtitle={`${items.length} items`}>
      <WarehouseClient initialItems={items} isAdmin={isAdmin(auth)} />
    </AppShell>
  );
}
