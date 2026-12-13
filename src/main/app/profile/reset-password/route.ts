import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";
import { hashPassword, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const currentPassword = String(body.current_password || body.old_password || "");
  const newPassword = String(body.new_password || "");

  if (!currentPassword) {
    return NextResponse.json(
      { status: 400, message: "Password lama wajib diisi" },
      { status: 400 }
    );
  }

  if (newPassword.length < 6) {
    return NextResponse.json(
      { status: 400, message: "Password baru minimal 6 karakter" },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({ where: { id: Number(auth.sub) } });
  if (!user) return NextResponse.json({ status: 404, message: "User tidak ditemukan" }, { status: 404 });

  if (!(await verifyPassword(currentPassword, user.password))) {
    return NextResponse.json({ status: 400, message: "Password lama salah" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(newPassword) },
  });

  return NextResponse.json({ status: 200, message: "Password berhasil diubah" });
}
