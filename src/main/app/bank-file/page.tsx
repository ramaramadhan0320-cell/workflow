import { redirect } from "next/navigation";
import fs from "fs/promises";
import path from "path";
import { getAuthFromRequest } from "@/lib/request-auth";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UploadBankFileClient } from "./upload-client";

export default async function BankFilePage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const dir = path.join(process.cwd(), "uploads", "bank-files");
  const files = await fs.readdir(dir).catch(() => []);

  return (
    <AppShell username={auth.username} role={auth.role} title="Document Vault" subtitle={`${files.length} files`}>
      <div className="space-y-6">
        <UploadBankFileClient />
        <Card className="border-slate-200">
        <CardHeader>
          <CardTitle>Daftar File ({files.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y text-sm">
          {files.map((f) => (
            <div key={f} className="py-2">{f}</div>
          ))}
          {files.length === 0 && <p className="py-4 text-muted-foreground">Belum ada file di Bank File.</p>}
        </CardContent>
      </Card>
      </div>
    </AppShell>
  );
}
