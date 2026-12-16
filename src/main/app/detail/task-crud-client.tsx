"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, CreditCard, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { StatusSelect } from "@/components/status-select";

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

  // Payment modal state (replaces native browser window.prompt)
  const [payTask, setPayTask] = useState<TaskRow | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("transfer");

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

  async function handlePaySubmit(e: FormEvent) {
    e.preventDefault();
    if (!payTask) return;
    const amount = Number(payAmount);
    if (!amount || amount <= 0) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/payment/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: payTask.id, amount, payment_method: payMethod, status: "paid" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Gagal mencatat pembayaran");
        return;
      }
      setPayTask(null);
      setPayAmount("");
      router.refresh();
    } finally {
      setBusy(false);
    }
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
                      <StatusSelect
                        value={t.status}
                        options={STATUS_OPTIONS}
                        onChange={(val) => handleStatusChange(t.id, val)}
                      />
                    ) : (
                      <StatusBadge status={t.status.replace("_", " ")} />
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-3">
                      <div className="flex flex-col items-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPayTask(t);
                            setPayAmount("");
                            setPayMethod("transfer");
                          }}
                          className="w-44 justify-start gap-1.5 text-xs"
                        >
                          <CreditCard className="h-3.5 w-3.5" /> Konfirmasi Pembayaran
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="w-44 justify-start gap-1.5 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => handleDelete(t.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </Button>
                      </div>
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

      {payTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setPayTask(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Konfirmasi Pembayaran Lunas</h3>
                <p className="text-xs text-slate-500">
                  #{payTask.id} · {payTask.task_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayTask(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handlePaySubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Nominal Pembayaran (Rp)</Label>
                <Input
                  type="number"
                  min="1"
                  placeholder="Contoh: 250000"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label>Metode Pembayaran</Label>
                <StatusSelect
                  value={payMethod}
                  options={[
                    { value: "transfer", label: "Transfer Bank" },
                    { value: "cash", label: "Cash / Tunai" },
                    { value: "e-wallet", label: "E-Wallet" },
                  ]}
                  onChange={setPayMethod}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setPayTask(null)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={busy}>
                  {busy ? "Menyimpan..." : "Konfirmasi Lunas"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
