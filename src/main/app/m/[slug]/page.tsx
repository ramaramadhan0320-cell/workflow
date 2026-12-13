import { notFound, redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";

export default async function CustomModuleIframePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const { slug } = await params;
  const mod = await prisma.customModule.findUnique({ where: { slug } }).catch(() => null);
  if (!mod) notFound();

  return (
    <AppShell username={auth.username} role={auth.role} title={mod.name} subtitle={mod.url}>
      <div className="flex h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-2 text-xs text-slate-600">
          <span className="truncate font-mono">{mod.url}</span>
          <a
            href={mod.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-medium text-blue-600 hover:underline"
          >
            Buka di tab baru <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <iframe
          src={mod.url}
          title={mod.name}
          className="h-full w-full flex-1 border-0"
          sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
        />
      </div>
    </AppShell>
  );
}
