import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckSquare, Users, Megaphone, Cpu, ArrowRight } from "lucide-react";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { ProfileAvatar } from "@/components/profile-avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatDate(isoDate: string | null): string {
  if (!isoDate) return "-";
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}-${month}-${year}`;
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await getAuthFromRequest();
  if (!user) redirect("/login");

  const [taskCount, userCount, annCount, warehouseCount, recentTasks, recentAnns, me] = await Promise.all([
    prisma.task.count().catch(() => 0),
    prisma.user.count({ where: { deleted_at: null } }).catch(() => 0),
    prisma.announcement.count().catch(() => 0),
    prisma.warehouseItem.count().catch(() => 0),
    prisma.task.findMany({ orderBy: { id: "desc" }, take: 5 }).catch(() => []),
    prisma.announcement.findMany({ orderBy: { created_at: "desc" }, take: 5 }).catch(() => []),
    prisma.user
      .findUnique({
        where: { id: Number(user.sub) },
        select: {
          username: true,
          email: true,
          alamat: true,
          pendidikan_terakhir: true,
          tempat_lahir: true,
          tanggal_lahir: true,
          tahun_mulai_bekerja: true,
          avatar_key: true,
          profile: true,
        },
      })
      .catch(() => null),
  ]);

  const kpis = [
    { label: "Total Tasks", value: taskCount, href: "/detail", icon: CheckSquare, tone: "bg-blue-50 text-blue-600" },
    { label: "Active Employees", value: userCount, href: "/roles", icon: Users, tone: "bg-emerald-50 text-emerald-600" },
    { label: "Announcements", value: annCount, href: "/announcement", icon: Megaphone, tone: "bg-amber-50 text-amber-600" },
    { label: "Warehouse Items", value: warehouseCount, href: "/warehouse", icon: Cpu, tone: "bg-violet-50 text-violet-600" },
  ];

  return (
    <AppShell username={user.username} role={user.role} title="Executive Dashboard" subtitle="Ringkasan operasional real-time">
      <div className="space-y-6">
        <Card className="gap-0 border-slate-200 py-0">
          <CardHeader className="border-b bg-slate-50/60 py-3.5">
            <CardTitle className="text-sm font-semibold">Profil Saya</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5 pt-5 sm:flex-row sm:items-start">
            <div className="flex justify-center sm:w-32 sm:shrink-0">
              <ProfileAvatar
                userId={Number(user.sub)}
                username={me?.username ?? user.username}
                photoKey={me?.avatar_key || me?.profile || null}
              />
            </div>
            <dl className="grid flex-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <Info label="Nama" value={me?.username ?? user.username} />
              <Info label="Email" value={me?.email || "-"} />
              <Info label="Alamat" value={me?.alamat || "-"} />
              <Info label="Pendidikan Terakhir" value={me?.pendidikan_terakhir || "-"} />
              <Info
                label="Tempat, Tanggal Lahir"
                value={`${me?.tempat_lahir || "-"}, ${formatDate(me?.tanggal_lahir ? me.tanggal_lahir.toISOString() : null)}`}
              />
              <Info label="Mulai Bekerja" value={me?.tahun_mulai_bekerja || "-"} />
            </dl>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map(({ label, value, href, icon: Icon, tone }) => (
            <Link key={label} href={href} className="group block">
              <Card className="border-slate-200 transition-all group-hover:border-slate-300 group-hover:shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {label}
                  </CardTitle>
                  <div className={`rounded-md p-2 ${tone}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent className="flex items-end justify-between">
                  <p className="text-3xl font-bold tracking-tight text-slate-900">{value}</p>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between border-b bg-slate-50/60 py-3.5">
              <CardTitle className="text-sm font-semibold">Recent Tasks</CardTitle>
              <Link href="/detail" className="text-xs font-medium text-blue-600 hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y text-sm">
                {recentTasks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50">
                    <div>
                      <p className="font-medium text-slate-900">{t.task_name}</p>
                      <p className="text-xs text-slate-500">{t.consumer ?? "Internal"}</p>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                ))}
                {recentTasks.length === 0 && (
                  <p className="px-5 py-8 text-center text-sm text-slate-500">Belum ada data task.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between border-b bg-slate-50/60 py-3.5">
              <CardTitle className="text-sm font-semibold">Latest Announcements</CardTitle>
              <Link href="/announcement" className="text-xs font-medium text-blue-600 hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y text-sm">
                {recentAnns.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50">
                    <div className="min-w-0 pr-4">
                      <p className="truncate font-medium text-slate-900">{a.title}</p>
                      <p className="truncate text-xs text-slate-500">{a.content}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
                {recentAnns.length === 0 && (
                  <p className="px-5 py-8 text-center text-sm text-slate-500">Belum ada pengumuman.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
