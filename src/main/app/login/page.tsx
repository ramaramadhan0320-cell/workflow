"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, ShieldCheck, Cpu, FileBarChart } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/login/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Username atau password salah");
        return;
      }
      router.push(data.redirect || "/dashboard");
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-slate-950 p-10 text-slate-100 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight">Workflow ERP</p>
            <p className="text-xs text-slate-400">Enterprise Resource & Operations</p>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white">
            Satu platform terpadu untuk operasional, HR, dan keuangan perusahaan.
          </h2>
          <div className="grid gap-4 text-sm text-slate-300">
            <div className="flex items-center gap-3">
              <Cpu className="h-5 w-5 text-blue-400" />
              <span>Absensi real-time & integrasi perangkat IoT Scanner</span>
            </div>
            <div className="flex items-center gap-3">
              <FileBarChart className="h-5 w-5 text-blue-400" />
              <span>Manajemen Task, Payroll, Slip Gaji & Laporan Transaksi</span>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-blue-400" />
              <span>Role-based access control & sinkronisasi Android API</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">© {new Date().getFullYear()} Workflow Enterprise Suite</p>
      </div>

      <main className="flex items-center justify-center bg-slate-50 p-6">
        <Card className="w-full max-w-md border-slate-200 shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight">Sign in</CardTitle>
            <CardDescription>Masukkan kredensial akun perusahaan Anda</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  name="username"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800" disabled={loading}>
                {loading ? "Memverifikasi..." : "Masuk ke Workspace"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
