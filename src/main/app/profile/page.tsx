import { redirect } from "next/navigation";
import { getAuthFromRequest } from "@/lib/request-auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/app-shell";
import { ProfileFormClient } from "./profile-form-client";

export default async function ProfilePage() {
  const auth = await getAuthFromRequest();
  if (!auth) redirect("/login");

  const user = await prisma.user
    .findUnique({ where: { id: Number(auth.sub) } })
    .catch(() => null);

  return (
    <AppShell username={auth.username} role={auth.role} title="My Profile" subtitle={user?.role ?? auth.role}>
      <ProfileFormClient
        userId={Number(auth.sub)}
        username={auth.username}
        profile={{
          id: Number(auth.sub),
          username: auth.username,
          email: user?.email ?? null,
          alamat: user?.alamat ?? null,
          pendidikan_terakhir: user?.pendidikan_terakhir ?? null,
          tempat_lahir: user?.tempat_lahir ?? null,
          tanggal_lahir: user?.tanggal_lahir ? user.tanggal_lahir.toISOString().slice(0, 10) : null,
          tahun_mulai_bekerja: user?.tahun_mulai_bekerja ?? null,
          avatar_key: user?.avatar_key ?? null,
          legacy_profile: user?.profile ?? null,
        }}
        initial={{
          username: user?.username ?? auth.username,
          email: user?.email ?? "",
          alamat: user?.alamat ?? "",
          bank_tujuan: user?.bank_tujuan ?? "",
          nomor_rekening: user?.nomor_rekening ?? "",
          pendidikan_terakhir: user?.pendidikan_terakhir ?? "",
          tempat_lahir: user?.tempat_lahir ?? "",
          tanggal_lahir: user?.tanggal_lahir ? user.tanggal_lahir.toISOString().slice(0, 10) : "",
          tahun_mulai_bekerja: user?.tahun_mulai_bekerja ?? "",
        }}
      />
    </AppShell>
  );
}
