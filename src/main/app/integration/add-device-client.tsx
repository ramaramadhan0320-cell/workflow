"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, ExternalLink, Activity, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";

export interface IotDeviceRow {
  id: number;
  device_name: string;
  category: string;
  system_type: string;
  publish_url: string | null;
  device_ip: string;
  device_port: number | null;
  api_token: string | null;
  status: string | null;
}

export function AddIotDeviceClient({ initialDevices }: { initialDevices: IotDeviceRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("sistem");
  const [systemType, setSystemType] = useState("absensi_rfid");
  const [ip, setIp] = useState("");
  const [publishUrl, setPublishUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !ip.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/integration/add-device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_name: name,
          category,
          system_type: category === "sistem" ? systemType : "none",
          device_ip: ip,
          publish_url: publishUrl || undefined,
        }),
      });
      if (res.ok) {
        setName("");
        setIp("");
        setPublishUrl("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handlePing(id: number) {
    await fetch("/integration/ping-device", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  async function handleDelete(id: number) {
    await fetch("/integration/remove-device", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Tambah Perangkat IoT (Sistem / Umum)</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <Input placeholder="Nama Device" value={name} onChange={(e) => setName(e.target.value)} required />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="sistem">IoT Sistem (API)</option>
              <option value="umum">IoT Umum (Utilitas)</option>
            </select>
            {category === "sistem" ? (
              <select
                value={systemType}
                onChange={(e) => setSystemType(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="absensi_rfid">Absensi RFID</option>
                <option value="stok_warna">Stok Sensor Warna</option>
              </select>
            ) : (
              <Input placeholder="Publish URL (https://...)" value={publishUrl} onChange={(e) => setPublishUrl(e.target.value)} />
            )}
            <Input placeholder="IP Address" value={ip} onChange={(e) => setIp(e.target.value)} required />
            {category === "sistem" && (
              <Input placeholder="Publish URL (opsional)" value={publishUrl} onChange={(e) => setPublishUrl(e.target.value)} />
            )}
            <Button type="submit" disabled={busy} className="gap-1.5">
              <Plus className="h-4 w-4" /> Tambah
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {initialDevices.map((d) => {
          const redirectUrl = d.publish_url || `http://${d.device_ip}:${d.device_port || 80}`;
          return (
            <Card key={d.id} className="border-slate-200">
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div>
                  <CardTitle className="text-base">{d.device_name}</CardTitle>
                  <p className="text-xs text-slate-500">
                    {d.category === "sistem" ? `IoT Sistem (${d.system_type})` : "IoT Umum"} · {d.device_ip}
                  </p>
                </div>
                <StatusBadge status={d.status} />
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {d.api_token && (
                  <p className="truncate rounded bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-700">
                    X-IOT-TOKEN: {d.api_token}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <a href={redirectUrl} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="gap-1">
                      <ExternalLink className="h-3.5 w-3.5" /> Redirect
                    </Button>
                  </a>
                  <Button size="sm" variant="outline" onClick={() => handlePing(d.id)} className="gap-1">
                    <Activity className="h-3.5 w-3.5" /> Test Ping
                  </Button>
                  <Button size="sm" variant="ghost" className="gap-1 text-red-600" onClick={() => handleDelete(d.id)}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {initialDevices.length === 0 && (
          <p className="py-6 text-sm text-slate-500">Belum ada perangkat IoT terdaftar.</p>
        )}
      </div>
    </div>
  );
}
