"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
    <Card className="border-slate-200">
      <CardHeader className="border-b bg-slate-50/60 py-3.5">
        <CardTitle className="text-sm font-semibold">Absensi Hari Ini</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3 pt-4">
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
      </CardContent>
    </Card>
  );
}
