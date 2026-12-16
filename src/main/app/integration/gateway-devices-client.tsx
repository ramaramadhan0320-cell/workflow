"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Radio, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import type { DiscoveredDevice } from "@/app/api/v2/iot/gateway/devices/route";

export function GatewayDevicesClient({
  online,
  error,
  devices,
}: {
  online: boolean;
  error?: string;
  devices: DiscoveredDevice[];
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState("");
  const [busyKey, setBusyKey] = useState("");

  async function handleCommand(deviceId: string, command: string) {
    const key = `${deviceId}:${command}`;
    setBusyKey(key);
    setFeedback("");
    try {
      const res = await fetch("/api/v2/iot/gateway/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device_id: deviceId, command }),
      });
      const data = await res.json().catch(() => ({}));
      setFeedback(data.message || (res.ok ? "Command terkirim" : "Gagal mengirim command"));
    } finally {
      setBusyKey("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <StatusBadge status={online ? "online" : "offline"} />
          <span className="text-sm text-slate-600">
            {online
              ? `OpenWrt Gateway terhubung (${devices.length} perangkat ditemukan secara dinamis)`
              : error || "OpenWrt Gateway offline"}
          </span>
        </div>
        <Button size="sm" variant="outline" onClick={() => router.refresh()} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Discovery
        </Button>
      </div>

      {feedback && (
        <p className="rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
          {feedback}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {devices.map((d) => (
          <Card key={d.device_id} className="border-slate-200">
            <CardHeader className="flex flex-row items-start justify-between pb-2">
              <div>
                <CardTitle className="text-base">{d.name}</CardTitle>
                <p className="font-mono text-xs text-slate-500">
                  {d.device_id} · adapter: {d.adapter}
                </p>
              </div>
              <StatusBadge status={d.mode === "control" ? "online" : "pending"} />
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {d.mode === "push" ? (
                <div className="flex items-center gap-2 rounded bg-slate-50 px-3 py-2 text-slate-600">
                  <Radio className="h-4 w-4 text-slate-400" />
                  <span>Info only (Push): emits {d.emits.join(", ") || "-"}</span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {d.actions.map((act) => {
                    const key = `${d.device_id}:${act.command}`;
                    return (
                      <Button
                        key={act.command}
                        size="sm"
                        variant="outline"
                        disabled={busyKey === key}
                        onClick={() => handleCommand(d.device_id, act.command)}
                        className="gap-1"
                      >
                        <Zap className="h-3.5 w-3.5" /> {act.label}
                      </Button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {online && devices.length === 0 && (
          <p className="py-6 text-sm text-slate-500">
            Gateway terhubung, tapi belum ada perangkat di <code>devices.json</code>.
          </p>
        )}
      </div>
    </div>
  );
}
