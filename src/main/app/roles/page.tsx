import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { RolesCrudClient } from "./roles-crud-client";

export default async function RolesPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const users = await prisma.user
    .findMany({ where: { deleted_at: null }, orderBy: { id: "asc" } })
    .catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Users & Roles" subtitle={`${users.length} active users`}>
      <RolesCrudClient
        initialUsers={users.map((u) => ({
          id: u.id,
          username: u.username,
          email: u.email,
          role: u.role,
        }))}
      />
    </AppShell>
  );
}
