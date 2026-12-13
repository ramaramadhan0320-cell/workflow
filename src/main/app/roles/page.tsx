import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function RolesPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const users = await prisma.user
    .findMany({ where: { deleted_at: null }, orderBy: { id: "asc" } })
    .catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Roles Management">
      <Card>
        <CardHeader>
          <CardTitle>Daftar Pengguna ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y text-sm">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium">{u.username}</p>
                  <p className="text-xs text-muted-foreground">{u.email ?? "-"}</p>
                </div>
                <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">{u.role}</span>
              </div>
            ))}
            {users.length === 0 && <p className="py-4 text-muted-foreground">Belum ada data user.</p>}
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}
