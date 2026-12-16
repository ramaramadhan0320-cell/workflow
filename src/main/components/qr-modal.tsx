"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function QrModal({
  user,
  onClose,
}: {
  user: { id: number; username: string } | null;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    QRCode.toDataURL(String(user.id), { width: 260, margin: 2 }).then((url) => {
      if (active) setDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs" onClick={onClose}>
      <div
        className="w-full max-w-xs rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">QR Absensi IoT</h3>
            <p className="text-xs text-slate-500">
              {user.username} · ID #{user.id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg border border-slate-100 bg-slate-50 p-4">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dataUrl} alt={`QR User ${user.id}`} className="h-52 w-52 rounded bg-white p-1 shadow-xs" />
          ) : (
            <div className="h-52 w-52 animate-pulse rounded bg-slate-200" />
          )}
          <p className="mt-2 font-mono text-xs text-slate-500">Payload: {user.id}</p>
        </div>

        <div className="mt-4 flex gap-2">
          {dataUrl && (
            <a href={dataUrl} download={`qr-${user.username}-${user.id}.png`} className="flex-1">
              <Button size="sm" className="w-full gap-1.5">
                <Download className="h-3.5 w-3.5" /> Download PNG
              </Button>
            </a>
          )}
          <Button size="sm" variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
