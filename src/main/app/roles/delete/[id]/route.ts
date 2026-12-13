import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const { id } = await params;
  if (Number(id) === Number(auth.sub)) {
    return NextResponse.json(
      { status: 400, message: "Tidak bisa menghapus akun sendiri" },
      { status: 400 }
    );
  }
  await prisma.user.update({
    where: { id: Number(id) },
    data: { deleted_at: new Date() },
  });

  return NextResponse.json({ status: 200, message: "User deleted" });
}
