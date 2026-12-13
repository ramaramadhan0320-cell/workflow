"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function UploadBankFileClient() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/bank-file/upload", { method: "POST", body: fd });
      const data = await res.json();
      setMsg(data.message || "Uploaded");
      if (res.ok) {
        setFile(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="border-slate-200">
      <CardHeader className="border-b bg-slate-50/60 py-3.5">
        <CardTitle className="text-sm font-semibold">Upload Dokumen</CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleUpload} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
          <Button type="submit" disabled={busy || !file} className="shrink-0 gap-1.5">
            <Upload className="h-4 w-4" /> Upload
          </Button>
          {msg && <span className="text-xs text-emerald-700">{msg}</span>}
        </form>
      </CardContent>
    </Card>
  );
}
