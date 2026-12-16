"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Trash2, Shield, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { StatusSelect } from "@/components/status-select";
import { QrModal } from "@/components/qr-modal";

export interface UserRow {
  id: number;
  username: string;
  email: string | null;
  role: string | null;
}

export function RolesCrudClient({ initialUsers }: { initialUsers: UserRow[] }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [gaji, setGaji] = useState("");
  const [rfid, setRfid] = useState("");
  const [role, setRole] = useState("karyawan");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [qrUser, setQrUser] = useState<{ id: number; username: string } | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/roles/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          role,
          gaji_total: gaji ? Number(gaji) : 0,
          rfid_id: rfid || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Gagal membuat user");
        return;
      }
      setUsername("");
      setPassword("");
      setGaji("");
      setRfid("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleRole(u: UserRow) {
    setError("");
    const nextRole = u.role === "admin" ? "karyawan" : "admin";
    const res = await fetch("/roles/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, role: nextRole }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal mengubah role");
      return;
    }
    router.refresh();
  }

  async function handleDelete(id: number) {
    setError("");
    const res = await fetch(`/roles/delete/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Gagal menghapus user");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Tambah Pengguna Baru</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6 items-center">
            <Input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required />
            <Input type="password" placeholder="Password (min 6)" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Input type="number" placeholder="Gaji Pokok (Rp)" value={gaji} onChange={(e) => setGaji(e.target.value)} />
            <Input placeholder="RFID ID (opsional)" value={rfid} onChange={(e) => setRfid(e.target.value)} />
            <StatusSelect
              value={role}
              options={[
                { value: "karyawan", label: "Karyawan" },
                { value: "admin", label: "Admin" },
                { value: "owner", label: "Owner" },
              ]}
              onChange={setRole}
            />
            <Button type="submit" disabled={busy} className="gap-1.5">
              <UserPlus className="h-4 w-4" /> Tambah
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Directory Pengguna ({initialUsers.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Username</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {initialUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">#{u.id}</td>
                  <td className="px-5 py-3 font-medium text-slate-900">{u.username}</td>
                  <td className="px-5 py-3 text-slate-600">{u.email ?? "-"}</td>
                  <td className="px-5 py-3"><StatusBadge status={u.role} /></td>
                  <td className="px-5 py-3">
                    <div className="flex flex-col items-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleRole(u)}
                        className="w-36 justify-start gap-1.5 text-xs"
                      >
                        <Shield className="h-3.5 w-3.5" /> Switch Role
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setQrUser({ id: u.id, username: u.username })}
                        className="w-36 justify-start gap-1.5 text-xs"
                      >
                        <QrCode className="h-3.5 w-3.5" /> Generate QR
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="w-36 justify-start gap-1.5 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleDelete(u.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <QrModal user={qrUser} onClose={() => setQrUser(null)} />
    </div>
  );
}
