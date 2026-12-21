import { redirect } from "next/navigation";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UploadBankFileClient } from "./upload-client";

export default async function BankFilePage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const where = isAdmin(auth) ? {} : { uploaded_by: Number(auth.sub) };
  const files = await prisma.bankFile.findMany({ where, orderBy: { created_at: "desc" }, take: 50 }).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Document Vault" subtitle={`${files.length} files`}>
      <div className="space-y-6">
        <UploadBankFileClient />
        <Card className="border-slate-200">
          <CardHeader className="border-b bg-slate-50/60 py-3.5">
            <CardTitle className="text-sm font-semibold">Daftar File ({files.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y text-sm">
            {files.map((f) => (
              <div key={f.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium text-slate-900">{f.original_name}</p>
                  <p className="font-mono text-xs text-slate-500">{f.storage_key}</p>
                </div>
                <a
                  href={`/bank-file/download/${f.id}`}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Download
                </a>
              </div>
            ))}
            {files.length === 0 && <p className="py-4 text-muted-foreground">Belum ada file di Bank File.</p>}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
