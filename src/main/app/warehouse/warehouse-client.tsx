"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Minus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface WarehouseItemRow {
  id: number;
  item_name: string;
  color_code: string;
  qty: number;
}

export function WarehouseClient({
  initialItems,
  isAdmin,
}: {
  initialItems: WarehouseItemRow[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [itemName, setItemName] = useState("");
  const [colorCode, setColorCode] = useState("");
  const [qty, setQty] = useState("0");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/v2/warehouse/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_name: itemName, color_code: colorCode, qty: Number(qty || 0) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Gagal menambah barang");
        return;
      }
      setItemName("");
      setColorCode("");
      setQty("0");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAdjust(id: number, delta: number) {
    setError("");
    const res = await fetch(`/api/v2/warehouse/items/${id}/adjust`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal mengubah stok");
      return;
    }
    router.refresh();
  }

  async function handleDelete(id: number) {
    setError("");
    const res = await fetch(`/api/v2/warehouse/items/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal menghapus barang");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {isAdmin && (
        <Card className="border-slate-200">
          <CardHeader className="border-b bg-slate-50/60 py-3.5">
            <CardTitle className="text-sm font-semibold">+ Tambah Barang & Kode Warna Sensor IoT</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-4">
              <Input placeholder="Nama Barang (mis. Bahan Baku A1)" value={itemName} onChange={(e) => setItemName(e.target.value)} required />
              <Input placeholder="Kode Warna (mis. hijau, ungu)" value={colorCode} onChange={(e) => setColorCode(e.target.value)} required />
              <Input type="number" min="0" placeholder="Stok Awal" value={qty} onChange={(e) => setQty(e.target.value)} />
              <Button type="submit" disabled={busy} className="gap-1.5">
                <Plus className="h-4 w-4" /> + Barang
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Master Stok Gudang ({initialItems.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Nama Barang</th>
                <th className="px-5 py-3">Kode Warna IoT</th>
                <th className="px-5 py-3 text-right">Qty</th>
                {isAdmin && <th className="px-5 py-3 text-right">Penyesuaian</th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {initialItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-medium text-slate-900">{item.item_name}</td>
                  <td className="px-5 py-3 font-mono text-xs capitalize text-slate-600">{item.color_code}</td>
                  <td className="px-5 py-3 text-right font-mono text-base font-bold">{item.qty}</td>
                  {isAdmin && (
                    <td className="px-5 py-3 text-right space-x-1">
                      <Button size="sm" variant="outline" onClick={() => handleAdjust(item.id, -1)} disabled={item.qty <= 0}>
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleAdjust(item.id, 1)}>
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
              {initialItems.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 4 : 3} className="px-5 py-10 text-center text-slate-500">
                    Belum ada barang di gudang.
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
