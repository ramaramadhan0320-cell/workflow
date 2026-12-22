"use client";

// TEMPORARY button: hapus sebelum deploy produksi.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function DeleteAttendanceButton({ id }: { id: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm("Hapus riwayat kehadiran ini? (tombol sementara)")) return;
    setBusy(true);
    try {
      const res = await fetch(`/absensi/delete/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        window.alert(data.message || "Gagal menghapus riwayat kehadiran");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={busy}
      title="Hapus (sementara)"
      aria-label={`Hapus riwayat kehadiran ${id}`}
      className="rounded-md border border-red-200 bg-red-50 p-1.5 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );
}
