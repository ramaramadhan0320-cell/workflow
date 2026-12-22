"use client";

import { useState, FormEvent, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QrModal } from "@/components/qr-modal";

export interface ProfileSummary {
  id: number;
  username: string;
  email: string | null;
  alamat: string | null;
  pendidikan_terakhir: string | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  tahun_mulai_bekerja: string | null;
  avatar_key: string | null;
  legacy_profile: string | null;
}

function formatDate(isoDate: string | null): string {
  if (!isoDate) return "-";
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}-${month}-${year}`;
}

function ProfileItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export function ProfileFormClient({
  userId,
  username,
  profile,
  initial,
}: {
  userId: number;
  username: string;
  profile: ProfileSummary;
  initial: { email: string; alamat: string; bank_tujuan: string; nomor_rekening: string };
}) {
  const router = useRouter();
  const [showQr, setShowQr] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [email, setEmail] = useState(initial.email);
  const [alamat, setAlamat] = useState(initial.alamat);
  const [bank, setBank] = useState(initial.bank_tujuan);
  const [rekening, setRekening] = useState(initial.nomor_rekening);
  const [profileMsg, setProfileMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");

  const photoKey = profile.avatar_key || profile.legacy_profile;
  const showPhoto = Boolean(photoKey) && !photoFailed;

  async function handlePhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setProfileMsg("");
    try {
      const form = new FormData();
      form.append("photo", file);
      const res = await fetch("/profile/photo", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      setProfileMsg(data.message || (res.ok ? "Foto profil diperbarui" : "Gagal mengunggah foto"));
      if (res.ok) {
        setPhotoFailed(false);
        router.refresh();
      }
    } finally {
      setPhotoBusy(false);
      e.target.value = "";
    }
  }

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
    <div className="space-y-6">
      <Card className="gap-0 border-slate-200 py-0">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Profil Saya</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 pt-5 sm:flex-row sm:items-start">
          <div className="flex flex-col items-center gap-2 sm:w-32 sm:shrink-0">
            {showPhoto ? (
              <img
                src={`/profile/photo/${profile.id}?v=${encodeURIComponent(photoKey ?? "")}`}
                alt={`Foto profil ${profile.username}`}
                onError={() => setPhotoFailed(true)}
                className="h-24 w-24 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-slate-900 text-2xl font-semibold text-white">
                {profile.username.slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="cursor-pointer text-xs font-medium text-blue-600 hover:underline">
              {photoBusy ? "Mengunggah..." : photoKey ? "Ganti foto" : "Unggah foto"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handlePhoto}
                disabled={photoBusy}
              />
            </label>
          </div>

          <dl className="grid flex-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <ProfileItem label="Nama" value={profile.username} />
            <ProfileItem label="Email" value={profile.email || "-"} />
            <ProfileItem label="Alamat" value={profile.alamat || "-"} />
            <ProfileItem label="Pendidikan Terakhir" value={profile.pendidikan_terakhir || "-"} />
            <ProfileItem
              label="Tempat, Tanggal Lahir"
              value={`${profile.tempat_lahir || "-"}, ${formatDate(profile.tanggal_lahir)}`}
            />
            <ProfileItem label="Mulai Bekerja" value={profile.tahun_mulai_bekerja || "-"} />
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="gap-0 border-slate-200 py-0">
          <CardHeader className="border-b bg-slate-50/60 py-3.5">
            <CardTitle className="text-sm font-semibold">Edit Profil</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 pb-4">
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

        <div className="space-y-3">
          <Button
            onClick={() => setShowPassword((open) => !open)}
            variant={showPassword ? "outline" : "default"}
            className="gap-1.5"
            aria-expanded={showPassword}
          >
            <KeyRound className="h-4 w-4" /> {showPassword ? "Tutup Ganti Password" : "Ganti Password"}
          </Button>

          {showPassword && (
            <Card className="gap-0 border-slate-200 py-0">
              <CardHeader className="border-b bg-slate-50/60 py-3.5">
                <CardTitle className="text-sm font-semibold">Ganti Password</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 pb-4">
                <form onSubmit={handlePassword} className="space-y-3">
                  <div className="space-y-1">
                    <Label>Password Lama</Label>
                    <Input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Password Baru (min 6 karakter)</Label>
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <Button type="submit" variant="outline">Update Password</Button>
                    {pwMsg && <span className="text-xs text-slate-600">{pwMsg}</span>}
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <QrModal user={showQr ? { id: userId, username } : null} onClose={() => setShowQr(false)} />
    </div>
  );
}
