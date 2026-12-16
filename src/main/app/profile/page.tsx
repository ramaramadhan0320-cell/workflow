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
        initial={{
          email: user?.email ?? "",
          alamat: user?.alamat ?? "",
          bank_tujuan: user?.bank_tujuan ?? "",
          nomor_rekening: user?.nomor_rekening ?? "",
        }}
      />
    </AppShell>
  );
}
