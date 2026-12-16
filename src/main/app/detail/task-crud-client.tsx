"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";

export interface TaskRow {
  id: number;
  task_name: string;
  consumer: string | null;
  status: string;
  date_entry: string | null;
}

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "payment_pending", label: "Payment Pending" },
  { value: "proses", label: "Proses" },
  { value: "finishing", label: "Finishing" },
  { value: "done", label: "Done" },
];

export function TaskCrudClient({
  initialTasks,
  isAdmin,
}: {
  initialTasks: TaskRow[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [taskName, setTaskName] = useState("");
  const [consumer, setConsumer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!taskName.trim()) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/task/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_name: taskName, consumer }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Gagal membuat task");
        return;
      }
      setTaskName("");
      setConsumer("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(id: number, status: string) {
    setError("");
    const res = await fetch("/task/update-status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal mengubah status task");
      return;
    }
    router.refresh();
  }

  async function handleQuickPay(t: TaskRow) {
    const raw = window.prompt(`Masukkan nominal pembayaran lunas untuk "${t.task_name}" (Rp):`);
    const amount = Number(raw);
    if (!amount || amount <= 0) return;
    setError("");
    const res = await fetch("/payment/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_id: t.id, amount, payment_method: "transfer", status: "paid" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal mencatat pembayaran");
      return;
    }
    router.refresh();
  }

  async function handleDelete(id: number) {
    setError("");
    const res = await fetch(`/task/delete/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal menghapus task");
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
            <CardTitle className="text-sm font-semibold">Tambah Task Baru</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row">
              <Input placeholder="Nama task..." value={taskName} onChange={(e) => setTaskName(e.target.value)} required />
              <Input placeholder="Consumer / Klien (opsional)" value={consumer} onChange={(e) => setConsumer(e.target.value)} />
              <Button type="submit" disabled={busy} className="shrink-0 gap-1.5">
                <Plus className="h-4 w-4" /> Tambah
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">All Tasks ({initialTasks.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Task Name</th>
                <th className="px-5 py-3">Consumer</th>
                <th className="px-5 py-3">Entry Date</th>
                <th className="px-5 py-3">Status</th>
                {isAdmin && <th className="px-5 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {initialTasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">#{t.id}</td>
                  <td className="px-5 py-3 font-medium text-slate-900">{t.task_name}</td>
                  <td className="px-5 py-3 text-slate-600">{t.consumer ?? "-"}</td>
                  <td className="px-5 py-3 text-slate-600">{t.date_entry ?? "-"}</td>
                  <td className="px-5 py-3">
                    {isAdmin ? (
                      <select
                        value={t.status}
                        onChange={(e) => handleStatusChange(t.id, e.target.value)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      >
                        {STATUS_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    ) : (
                      <StatusBadge status={t.status.replace("_", " ")} />
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-3 text-right space-x-1">
                      <Button size="sm" variant="outline" onClick={() => handleQuickPay(t)} title="Konfirmasi Pembayaran">
                        <CreditCard className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(t.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
              {initialTasks.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="px-5 py-10 text-center text-slate-500">Belum ada data task.</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
