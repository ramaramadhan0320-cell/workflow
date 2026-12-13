import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { ModulesCrudClient } from "./modules-crud-client";

export default async function ModulesPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");
  if (!isAdmin(auth)) redirect("/dashboard");

  const modules = await prisma.customModule.findMany({ orderBy: { id: "asc" } }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Modular Apps" subtitle={`${modules.length} modules`}>
      <ModulesCrudClient
        initialModules={modules.map((m) => ({
          id: m.id,
          name: m.name,
          slug: m.slug,
          url: m.url,
        }))}
      />
    </AppShell>
  );
}
