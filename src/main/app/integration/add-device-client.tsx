"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AddIotDeviceClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [ip, setIp] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !ip.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/integration/add-device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device_name: name, device_ip: ip, location }),
      });
      if (res.ok) {
        setName("");
        setIp("");
        setLocation("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="border-slate-200">
      <CardHeader className="border-b bg-slate-50/60 py-3.5">
        <CardTitle className="text-sm font-semibold">Registrasi Perangkat IoT</CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-4">
          <Input placeholder="Nama device (mis. Lobby Scanner)" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input placeholder="IP Address (mis. 192.168.1.50)" value={ip} onChange={(e) => setIp(e.target.value)} required />
          <Input placeholder="Lokasi (opsional)" value={location} onChange={(e) => setLocation(e.target.value)} />
          <Button type="submit" disabled={busy} className="gap-1.5">
            <Plus className="h-4 w-4" /> Tambah Device
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
