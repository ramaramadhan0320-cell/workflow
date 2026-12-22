"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CollapsibleCard } from "@/components/collapsible-card";

export function AbsenActionClient() {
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
    </CollapsibleCard>
  );
}
