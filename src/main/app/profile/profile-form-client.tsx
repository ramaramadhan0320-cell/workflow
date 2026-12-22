"use client";

import { useState, FormEvent, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, QrCode, X } from "lucide-react";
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

export interface ProfileInitial {
  username: string;
  email: string;
  alamat: string;
  bank_tujuan: string;
  nomor_rekening: string;
  pendidikan_terakhir: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  tahun_mulai_bekerja: string;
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
  initial: ProfileInitial;
}) {
  const router = useRouter();
  const [showQr, setShowQr] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const [name, setName] = useState(initial.username);
  const [email, setEmail] = useState(initial.email);
  const [alamat, setAlamat] = useState(initial.alamat);
  const [bank, setBank] = useState(initial.bank_tujuan);
  const [rekening, setRekening] = useState(initial.nomor_rekening);
  const [pendidikan, setPendidikan] = useState(initial.pendidikan_terakhir);
  const [tempatLahir, setTempatLahir] = useState(initial.tempat_lahir);
  const [tanggalLahir, setTanggalLahir] = useState(initial.tanggal_lahir);
  const [tahunMulai, setTahunMulai] = useState(initial.tahun_mulai_bekerja);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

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
    setProfileErr("");
    const res = await fetch("/profile/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: name,
        email,
        alamat,
        bank_tujuan: bank,
        nomor_rekening: rekening,
        pendidikan_terakhir: pendidikan,
        tempat_lahir: tempatLahir,
        tanggal_lahir: tanggalLahir,
        tahun_mulai_bekerja: tahunMulai,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setProfileErr(data.message || "Gagal menyimpan profil");
      return;
    }
    setProfileMsg("Profil berhasil disimpan");
    router.refresh();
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
        <CardContent className="flex flex-col gap-5 pt-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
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
          </div>
        </CardContent>
      </Card>

      <Card className="gap-0 border-slate-200 py-0">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Edit Profil</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 pb-4">
          <form onSubmit={handleProfile} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Nama</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Alamat</Label>
                <Input value={alamat} onChange={(e) => setAlamat(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Pendidikan Terakhir</Label>
                <Input value={pendidikan} onChange={(e) => setPendidikan(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Tempat Lahir</Label>
                <Input value={tempatLahir} onChange={(e) => setTempatLahir(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Tanggal Lahir</Label>
                <Input type="date" value={tanggalLahir} onChange={(e) => setTanggalLahir(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Mulai Bekerja (tahun)</Label>
                <Input
                  placeholder="mis. 2020"
                  maxLength={10}
                  value={tahunMulai}
                  onChange={(e) => setTahunMulai(e.target.value)}
                />
              </div>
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

            {profileErr && <p className="text-xs text-red-600">{profileErr}</p>}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit">Simpan Profil</Button>
              <Button type="button" variant="outline" onClick={() => setShowQr(true)} className="gap-1.5">
                <QrCode className="h-4 w-4" /> Generate QR Saya
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPassword(true)}
                className="gap-1.5"
              >
                <KeyRound className="h-4 w-4" /> Ganti Password
              </Button>
              {profileMsg && <span className="text-xs text-slate-600">{profileMsg}</span>}
            </div>
          </form>
        </CardContent>
      </Card>

      {showPassword && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setShowPassword(false)}
        >
          <Card
            className="w-full max-w-md gap-0 border-slate-200 py-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b bg-slate-50/60 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">Ganti Password</h3>
              <button
                type="button"
                onClick={() => setShowPassword(false)}
                aria-label="Tutup"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <CardContent className="pt-4 pb-4">
              <form onSubmit={handlePassword} className="space-y-3">
                <div className="space-y-1">
                  <Label>Password Lama</Label>
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    autoFocus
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
                  <Button type="submit">Update Password</Button>
                  <Button type="button" variant="outline" onClick={() => setShowPassword(false)}>
                    Batal
                  </Button>
                  {pwMsg && <span className="text-xs text-slate-600">{pwMsg}</span>}
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      <QrModal user={showQr ? { id: userId, username } : null} onClose={() => setShowQr(false)} />
    </div>
  );
}
