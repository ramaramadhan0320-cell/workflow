import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function ProfilePage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const user = await prisma.user
    .findUnique({ where: { id: Number(auth.sub) } })
    .catch(() => null);

  return (
    <AppShell username={auth.username} role={auth.role} title="Profile">
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>{user?.username ?? auth.username}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><span className="text-muted-foreground">Role:</span> {user?.role ?? auth.role}</p>
          <p><span className="text-muted-foreground">Email:</span> {user?.email ?? "-"}</p>
          <p><span className="text-muted-foreground">Alamat:</span> {user?.alamat ?? "-"}</p>
          <p><span className="text-muted-foreground">Bank:</span> {user?.bank_tujuan ?? "-"} ({user?.nomor_rekening ?? "-"})</p>
        </CardContent>
      </Card>
    </AppShell>
  );
}
