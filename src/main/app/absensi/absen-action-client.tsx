"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CollapsibleCard } from "@/components/collapsible-card";

export interface AbsensiProfile {
  username: string;
  email: string | null;
  alamat: string | null;
  pendidikan_terakhir: string | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  tahun_mulai_bekerja: string | null;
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

  return (
    <CollapsibleCard title="Absensi Hari Ini">
      <div className="flex flex-wrap items-center gap-3">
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

      {profile && (
        <dl className="mt-4 grid gap-4 border-t border-slate-200 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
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
      )}
    </CollapsibleCard>
  );
}
