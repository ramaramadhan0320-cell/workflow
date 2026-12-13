"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface CustomModuleRow {
  id: number;
  name: string;
  slug: string;
  url: string;
}

export function ModulesCrudClient({ initialModules }: { initialModules: CustomModuleRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isHttpOnHttps =
    typeof window !== "undefined" &&
    window.location.protocol === "https:" &&
    url.trim().toLowerCase().startsWith("http://");

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Gagal menambahkan modul");
        return;
      }
      setName("");
      setUrl("");
      window.dispatchEvent(new Event("modules-updated"));
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    setError("");
    const res = await fetch(`/api/modules/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal menghapus modul");
      return;
    }
    window.dispatchEvent(new Event("modules-updated"));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Tambah Modul Modular (Iframe)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          {error && (
            <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          {isHttpOnHttps && (
            <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Peringatan: ERP berjalan di HTTPS, iframe ke URL HTTP dapat diblokir browser (Mixed Content).
            </p>
          )}
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3">
            <Input
              placeholder="Nama modul (mis. Inventory)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              placeholder="URL target (http://... atau https://...)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <Button type="submit" disabled={busy} className="gap-1.5">
              <Plus className="h-4 w-4" /> Tambah Modul
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Modul Terpasang ({initialModules.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Nama</th>
                <th className="px-5 py-3">Route</th>
                <th className="px-5 py-3">Target URL</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {initialModules.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-slate-900">{m.name}</td>
                  <td className="px-5 py-3 font-mono text-xs text-blue-600">
                    <Link href={`/m/${m.slug}`} className="hover:underline">
                      /m/{m.slug}
                    </Link>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{m.url}</td>
                  <td className="px-5 py-3 text-right space-x-1">
                    <Link href={`/m/${m.slug}`}>
                      <Button size="sm" variant="outline">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(m.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
              {initialModules.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                    Belum ada modul modular. Tambahkan di form atas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
