"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";

export interface ReportRow {
  id: number;
  nama_transaksi: string;
  tipe_transaksi: string | null;
  nominal: number;
}

export function ReportCrudClient({ initialReports }: { initialReports: ReportRow[] }) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [tipe, setTipe] = useState("pengeluaran");
  const [nominal, setNominal] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!nama.trim() || !Number(nominal)) return;
    setError("");
    setBusy(true);
    try {
      const amount = Number(nominal);
      const res = await fetch("/report/add-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_transaksi: nama,
          tipe_transaksi: tipe,
          // Only "pemasukan" adds to the balance; pengeluaran, cashbon and bonus are outflows.
          harga: tipe === "pemasukan" ? 0 : amount,
          harga_masuk: tipe === "pemasukan" ? amount : 0,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Gagal menyimpan transaksi");
        return;
      }
      setNama("");
      setNominal("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    setError("");
    const res = await fetch(`/report/delete-transaction/${id}`, { method: "POST" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal menghapus transaksi");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Catat Transaksi Baru</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-4">
            <Input placeholder="Nama transaksi..." value={nama} onChange={(e) => setNama(e.target.value)} required />
            <select
              value={tipe}
              onChange={(e) => setTipe(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="pengeluaran">Pengeluaran</option>
              <option value="pemasukan">Pemasukan</option>
              <option value="cashbon">Cashbon</option>
              <option value="bonus">Bonus</option>
            </select>
            <Input type="number" min="1" placeholder="Nominal (Rp)" value={nominal} onChange={(e) => setNominal(e.target.value)} required />
            <Button type="submit" disabled={busy} className="gap-1.5">
              <Plus className="h-4 w-4" /> Simpan
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Ledger Transaksi ({initialReports.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Transaksi</th>
                <th className="px-5 py-3">Tipe</th>
                <th className="px-5 py-3 text-right">Nominal</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {initialReports.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-slate-900">{r.nama_transaksi}</td>
                  <td className="px-5 py-3"><StatusBadge status={r.tipe_transaksi} /></td>
                  <td className="px-5 py-3 text-right font-mono font-medium">
                    Rp {r.nominal.toLocaleString("id-ID")}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(r.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
              {initialReports.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">Belum ada transaksi.</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
