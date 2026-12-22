"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CollapsibleCard } from "@/components/collapsible-card";
import { ProfileAvatar } from "@/components/profile-avatar";
import type { ProfileSummaryData } from "@/components/profile-summary-card";

function formatDate(isoDate: string | null): string {
  if (!isoDate) return "-";
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}-${month}-${year}`;
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export interface TodayAttendance {
  status: string;
  jamMasuk: string | null;
}

export function AbsenActionClient({
  profile,
  today,
}: {
  profile: ProfileSummaryData | null;
  today: TodayAttendance | null;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = Boolean(today);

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
      {profile && (
        <div className="flex flex-col gap-5 pb-5 sm:flex-row sm:items-start">
          <div className="flex justify-center sm:w-32 sm:shrink-0">
            <ProfileAvatar userId={profile.id} username={profile.username} photoKey={profile.photo_key} />
          </div>
          <dl className="grid flex-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <Info label="Nama" value={profile.username} />
            <Info label="Email" value={profile.email || "-"} />
            <Info label="Alamat" value={profile.alamat || "-"} />
            <Info label="Pendidikan Terakhir" value={profile.pendidikan_terakhir || "-"} />
            <Info
              label="Tempat, Tanggal Lahir"
              value={`${profile.tempat_lahir || "-"}, ${formatDate(profile.tanggal_lahir)}`}
            />
            <Info label="Mulai Bekerja" value={profile.tahun_mulai_bekerja || "-"} />
          </dl>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
        <Button
          onClick={() => handleAbsen("hadir")}
          disabled={busy || locked}
          className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
        >
          <CheckCircle2 className="h-4 w-4" /> Absen Hadir
        </Button>
        <Button
          variant="outline"
          onClick={() => handleAbsen("izin")}
          disabled={busy || locked}
          className="border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
        >
          Izin
        </Button>
        <Button
          variant="outline"
          onClick={() => handleAbsen("sakit")}
          disabled={busy || locked}
          className="border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100"
        >
          Sakit
        </Button>
        {today && (
          <span className="text-sm text-slate-600">
            Sudah tercatat hari ini: <span className="font-semibold capitalize">{today.status}</span>
            {today.jamMasuk ? ` pukul ${today.jamMasuk}` : ""}
          </span>
        )}
        {msg && <span className="text-sm text-emerald-700">{msg}</span>}
      </div>
    </CollapsibleCard>
  );
}
