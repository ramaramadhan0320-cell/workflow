"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CollapsibleCard } from "@/components/collapsible-card";

export interface AbsensiProfile {
  id: number;
  username: string;
  email: string | null;
  alamat: string | null;
  pendidikan_terakhir: string | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  tahun_mulai_bekerja: string | null;
  avatar_key: string | null;
  legacy_profile: string | null;
}

function formatDate(isoDate: string | null): string {
  if (!isoDate) return "-";
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}-${month}-${year}`;
}

function ProfileItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export function AbsenActionClient({ profile }: { profile: AbsensiProfile | null }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const photoKey = profile ? profile.avatar_key || profile.legacy_profile : null;

  async function handleAbsen(status: string) {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/absensi/absen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      setMsg(data.message || "Absensi tercatat");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handlePhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setMsg("");
    try {
      const form = new FormData();
      form.append("photo", file);
      const res = await fetch("/profile/photo", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      setMsg(data.message || (res.ok ? "Foto profil diperbarui" : "Gagal mengunggah foto"));
      if (res.ok) router.refresh();
    } finally {
      setPhotoBusy(false);
      e.target.value = "";
    }
  }

  return (
    <CollapsibleCard title="Absensi Hari Ini">
      {profile && (
        <div className="flex flex-col gap-5 pb-5 sm:flex-row sm:items-start">
          <div className="flex flex-col items-center gap-2 sm:w-32 sm:shrink-0">
            {photoKey ? (
              <img
                src={`/profile/photo/${profile.id}?v=${encodeURIComponent(photoKey)}`}
                alt={`Foto profil ${profile.username}`}
                className="h-24 w-24 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-900 text-2xl font-semibold text-white">
                {profile.username.slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="cursor-pointer text-xs font-medium text-blue-600 hover:underline">
              {photoBusy ? "Mengunggah..." : photoKey ? "Ganti foto" : "Unggah foto"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handlePhoto}
                disabled={photoBusy}
              />
            </label>
          </div>

          <dl className="grid flex-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <ProfileItem label="Nama" value={profile.username} />
            <ProfileItem label="Email" value={profile.email || "-"} />
            <ProfileItem label="Alamat" value={profile.alamat || "-"} />
            <ProfileItem label="Pendidikan Terakhir" value={profile.pendidikan_terakhir || "-"} />
            <ProfileItem
              label="Tempat, Tanggal Lahir"
              value={`${profile.tempat_lahir || "-"}, ${formatDate(profile.tanggal_lahir)}`}
            />
            <ProfileItem label="Mulai Bekerja" value={profile.tahun_mulai_bekerja || "-"} />
          </dl>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
        <Button onClick={() => handleAbsen("hadir")} disabled={busy} className="gap-1.5">
          <CheckCircle2 className="h-4 w-4" /> Absen Hadir
        </Button>
        <Button variant="outline" onClick={() => handleAbsen("izin")} disabled={busy}>
          Izin
        </Button>
        <Button variant="outline" onClick={() => handleAbsen("sakit")} disabled={busy}>
          Sakit
        </Button>
        {msg && <span className="text-sm text-emerald-700">{msg}</span>}
      </div>
    </CollapsibleCard>
  );
}
