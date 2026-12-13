import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AnnouncementPage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const items = await prisma.announcement
    .findMany({ orderBy: { created_at: "desc" }, take: 50 })
    .catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Announcement">
      <div className="space-y-4">
        {items.map((a) => (
          <Card key={a.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{a.title}</CardTitle>
                <span className="rounded bg-muted px-2 py-0.5 text-xs">{a.status}</span>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{a.content}</CardContent>
          </Card>
        ))}
        {items.length === 0 && <p className="text-sm text-muted-foreground">Belum ada pengumuman.</p>}
      </div>
    </AppShell>
  );
}
