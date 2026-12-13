import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { AnnouncementCrudClient } from "./announcement-crud-client";

export default async function AnnouncementPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const items = await prisma.announcement
    .findMany({ orderBy: { created_at: "desc" }, take: 50 })
    .catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Announcements" subtitle={`${items.length} posts`}>
      <AnnouncementCrudClient
        isAdmin={isAdmin(auth)}
        initialItems={items.map((a) => ({
          id: a.id,
          title: a.title,
          content: a.content,
          status: a.status,
        }))}
      />
    </AppShell>
  );
}
