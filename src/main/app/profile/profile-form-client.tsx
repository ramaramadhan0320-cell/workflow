"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QrModal } from "@/components/qr-modal";

export function ProfileFormClient({
  userId,
  username,
  initial,
}: {
  userId: number;
  username: string;
  initial: { email: string; alamat: string; bank_tujuan: string; nomor_rekening: string };
}) {
  const router = useRouter();
  const [showQr, setShowQr] = useState(false);
  const [email, setEmail] = useState(initial.email);
  const [alamat, setAlamat] = useState(initial.alamat);
  const [bank, setBank] = useState(initial.bank_tujuan);
  const [rekening, setRekening] = useState(initial.nomor_rekening);
  const [profileMsg, setProfileMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");

  async function handleProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    const res = await fetch("/profile/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, alamat, bank_tujuan: bank, nomor_rekening: rekening }),
    });
    setProfileMsg(res.ok ? "Profil berhasil disimpan" : "Gagal menyimpan profil");
    if (res.ok) router.refresh();
  }

  async function handlePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg("");
    const res = await fetch("/profile/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
    const data = await res.json();
    setPwMsg(data.message || (res.ok ? "Password diubah" : "Gagal mengubah password"));
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Edit Profil</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleProfile} className="space-y-3">
            <div className="space-y-1">
              <Label>Email</Label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Alamat</Label>
              <Input value={alamat} onChange={(e) => setAlamat(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Bank / E-Wallet Tujuan</Label>
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Pilih Bank / E-Wallet</option>
                  {["BCA", "Mandiri", "BNI", "BRI", "SeaBank", "DANA", "OVO", "GoPay"].map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>Nomor Rekening / HP</Label>
                <Input value={rekening} onChange={(e) => setRekening(e.target.value)} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit">Simpan Profil</Button>
              <Button type="button" variant="outline" onClick={() => setShowQr(true)} className="gap-1.5">
                <QrCode className="h-4 w-4" /> Generate QR Saya
              </Button>
              {profileMsg && <span className="text-xs text-slate-600">{profileMsg}</span>}
            </div>
          </form>
        </CardContent>
      </Card>

      <QrModal user={showQr ? { id: userId, username } : null} onClose={() => setShowQr(false)} />

      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Ganti Password</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handlePassword} className="space-y-3">
            <div className="space-y-1">
              <Label>Password Lama</Label>
              <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Password Baru (min 6 karakter)</Label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" variant="outline">Update Password</Button>
              {pwMsg && <span className="text-xs text-slate-600">{pwMsg}</span>}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
