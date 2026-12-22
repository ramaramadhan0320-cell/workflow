"use client";

import { useRef, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, CreditCard, X, ChevronDown } from "lucide-react";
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
  image_key?: string | null;
  payment?: { id: number; amount: number; method: string; status: string; date: string | null } | null;
}

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "payment_pending", label: "Payment Pending" },
  { value: "proses", label: "Proses" },
  { value: "finishing", label: "Finishing" },
  { value: "done", label: "Done" },
];

// New tasks start before any work or payment happens, so only these make sense.
const CREATE_STATUS_OPTIONS = STATUS_OPTIONS.filter((o) =>
  ["pending", "payment_pending"].includes(o.value)
);

const PAY_STATUS_OPTIONS = [
  { value: "paid", label: "Sudah dibayar" },
  { value: "unpaid", label: "Belum dibayar" },
];

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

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
  const [status, setStatus] = useState("pending");
  const [dateEntry, setDateEntry] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Payment modal state (replaces native browser window.prompt)
  const [payTask, setPayTask] = useState<TaskRow | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("transfer");
  const [payStatus, setPayStatus] = useState("paid");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const payLocked = payTask?.payment?.status === "paid";
  const [previewTask, setPreviewTask] = useState<TaskRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formHover, setFormHover] = useState(false);
  const showForm = formOpen || formHover;
  const [createOpen, setCreateOpen] = useState(false);
  const [createPinned, setCreatePinned] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const showCreate = createOpen || createPinned;

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!taskName.trim()) return;
    setError("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("task_name", taskName);
      form.append("consumer", consumer);
      form.append("status", status);
      form.append("date_entry", dateEntry);
      form.append("note", note);
      if (imageFile) form.append("image", imageFile);

      const res = await fetch("/task/store", { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Gagal membuat task");
        return;
      }
      setTaskName("");
      setConsumer("");
      setStatus("pending");
      setDateEntry(new Date().toISOString().slice(0, 10));
      setNote("");
      setImageFile(null);
      formRef.current?.reset();
      setCreatePinned(false);
      setCreateOpen(false);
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
        body: JSON.stringify({
          ...(payTask.payment ? { id: payTask.payment.id } : {}),
          task_id: payTask.id,
          amount,
          payment_method: payMethod,
          status: payStatus,
          payment_date: payDate,
        }),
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
        <Card
          className="gap-0 border-slate-200 py-0"
          onMouseEnter={() => setFormHover(true)}
          onMouseLeave={() => setFormHover(false)}
        >
          <button
            type="button"
            onClick={() => setFormOpen((open) => !open)}
            aria-expanded={showForm}
            aria-controls="task-create-form"
            className="flex w-full items-center justify-between border-b bg-slate-50/60 px-5 py-3.5 text-left transition hover:bg-slate-100/70"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Plus className="h-4 w-4" /> Tambah Task Baru
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-500 transition-transform duration-300 ${showForm ? "rotate-180" : ""}`}
            />
          </button>
          <div
            inert={!showForm}
            aria-hidden={!showForm}
            className={`grid transition-all duration-500 ease-out ${
              showForm ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <form id="task-create-form" onSubmit={handleCreate} className="grid gap-3 px-5 py-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="task-name">Nama Pesanan</Label>
                  <Input
                    id="task-name"
                    placeholder="Nama pesanan..."
                    value={taskName}
                    onChange={(e) => setTaskName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="task-consumer">Nama Customer</Label>
                  <Input
                    id="task-consumer"
                    placeholder="Nama customer (opsional)"
                    value={consumer}
                    onChange={(e) => setConsumer(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <StatusSelect value={status} options={CREATE_STATUS_OPTIONS} onChange={setStatus} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="task-date">Date In Task</Label>
                  <Input
                    id="task-date"
                    type="date"
                    value={dateEntry}
                    onChange={(e) => setDateEntry(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="task-note">Note</Label>
                  <textarea
                    id="task-note"
                    rows={2}
                    placeholder="Catatan task..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs outline-none placeholder:text-slate-400 focus:border-slate-300 focus:ring-2 focus:ring-slate-200"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="task-image">Upload Image</Label>
                  <Input
                    id="task-image"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  />
                  {imageFile ? (
                    <p className="text-xs text-slate-500">
                      {imageFile.name} · {Math.max(1, Math.round(imageFile.size / 1024))} KB
                    </p>
                  ) : null}
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={busy} className="shrink-0 gap-1.5">
                    <Plus className="h-4 w-4" /> {busy ? "Menyimpan..." : "Tambah Task"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </Card>
      )}

      <Card className="gap-0 border-slate-200 py-0">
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
                <th className="px-5 py-3 text-right">Image</th>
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
                        options={STATUS_OPTIONS.filter((o) => {
                          if (o.value === t.status) return true;
                          return t.payment?.status === "paid"
                            ? o.value !== "pending" && o.value !== "payment_pending"
                            : ["pending", "payment_pending"].includes(o.value);
                        })}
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
                            setPayAmount(t.payment ? String(t.payment.amount) : "");
                            setPayMethod(t.payment?.method || "transfer");
                            setPayStatus(t.payment?.status || "paid");
                            setPayDate(t.payment?.date || new Date().toISOString().slice(0, 10));
                          }}
                          className="w-44 justify-start gap-1.5 text-xs"
                        >
                          <CreditCard className="h-3.5 w-3.5" />{" "}
                          {t.payment?.status === "paid" ? "Lihat Pembayaran" : t.payment ? "Edit Pembayaran" : "Konfirmasi Pembayaran"}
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
                  <td className="px-5 py-3 text-right">
                    {t.image_key ? (
                      <button
                        type="button"
                        onClick={() => setPreviewTask(t)}
                        aria-label={`Perbesar gambar task ${t.task_name}`}
                        className="inline-block rounded-md border border-slate-200 transition hover:ring-2 hover:ring-slate-300"
                      >
                        <img
                          src={`/task/image/${t.id}`}
                          alt={`Gambar task ${t.task_name}`}
                          className="h-10 w-10 rounded-md object-cover"
                        />
                      </button>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
              {initialTasks.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="px-5 py-10 text-center text-slate-500">Belum ada data task.</td>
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
                <h3 className="text-sm font-semibold text-slate-900">
                  {payLocked ? "Detail Pembayaran" : payTask.payment ? "Edit Pembayaran" : "Konfirmasi Pembayaran"}
                </h3>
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
            {payLocked ? (
              <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Total dibayar</span>
                  <span className="font-semibold text-emerald-800">
                    Rp {formatRupiah(Number(payTask.payment?.amount ?? 0))}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Metode</span>
                  <span className="font-medium text-slate-900">{payTask.payment?.method || "-"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Status</span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                    Sudah dibayar
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Tanggal</span>
                  <span className="font-medium text-slate-900">{payTask.payment?.date || "-"}</span>
                </div>
                <p className="pt-1 text-xs text-slate-500">
                  Pembayaran yang sudah dikonfirmasi tidak bisa diubah.
                </p>
              </div>
            ) : (
            <form onSubmit={handlePaySubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Total Dibayar (Rp)</Label>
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
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Status Pembayaran</Label>
                  <StatusSelect value={payStatus} options={PAY_STATUS_OPTIONS} onChange={setPayStatus} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pay-date">Tanggal Pembayaran</Label>
                  <Input id="pay-date" type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setPayTask(null)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={busy}>
                  {busy ? "Menyimpan..." : payStatus === "paid" ? "Konfirmasi Lunas" : "Simpan Pembayaran"}
                </Button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {previewTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setPreviewTask(null)}
        >
          <div className="relative w-[92vw] max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewTask(null)}
              aria-label="Tutup preview"
              className="absolute -right-3 -top-3 rounded-full bg-white p-1.5 text-slate-600 shadow-md hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={`/task/image/${previewTask.id}`}
              alt={`Gambar task ${previewTask.task_name}`}
              className="max-h-[85vh] w-full rounded-lg bg-white object-contain"
            />
            <p className="mt-2 text-center text-xs text-white/80">
              #{previewTask.id} · {previewTask.task_name}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
