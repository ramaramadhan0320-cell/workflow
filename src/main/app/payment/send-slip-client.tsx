"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SendSlipClient() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSend() {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/payment/send-slip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      setMsg(data.message || "Slip dikirim");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button onClick={handleSend} disabled={busy} className="gap-1.5">
        <Send className="h-4 w-4" /> Kirim Slip Gaji
      </Button>
      {msg && <span className="text-sm text-emerald-700">{msg}</span>}
    </div>
  );
}
