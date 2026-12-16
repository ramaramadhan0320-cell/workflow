"use client";

import { useRouter } from "next/navigation";
import { Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface SlipRow {
  id: number;
  user_id: number;
  filename: string;
  storage_key: string | null;
  status: string | null;
}

export function PaymentMgmtClient({ slips }: { slips: SlipRow[] }) {
  const router = useRouter();

  async function handleAction(endpoint: string, id: number) {
    await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.refresh();
  }

  return (
    <Card className="border-slate-200">
      <CardHeader className="border-b bg-slate-50/60 py-3.5">
        <CardTitle className="text-sm font-semibold">Antrean Verifikasi Slip Gaji ({slips.length})</CardTitle>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3">File / Storage Key</th>
              <th className="px-5 py-3">User ID</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {slips.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-5 py-3 font-mono text-xs text-slate-900">{s.storage_key || s.filename}</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-600">#{s.user_id}</td>
                <td className="px-5 py-3"><StatusBadge status={s.status} /></td>
                <td className="px-5 py-3 text-right space-x-1">
                  {s.status !== "acc" && s.status !== "flushed" && (
                    <Button size="sm" variant="outline" onClick={() => handleAction("/payment-management/acc", s.id)} className="gap-1">
                      <Check className="h-3.5 w-3.5" /> ACC
                    </Button>
                  )}
                  {s.status !== "flushed" && (
                    <Button size="sm" variant="ghost" className="gap-1 text-red-600" onClick={() => handleAction("/payment-management/flush", s.id)}>
                      <Trash2 className="h-3.5 w-3.5" /> Flush
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {slips.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-slate-500">Belum ada antrean slip gaji.</td>
              </tr>
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
