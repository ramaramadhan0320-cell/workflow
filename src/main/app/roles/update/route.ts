import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { sanitizeUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return NextResponse.json({ status: 400, message: "User id wajib" }, { status: 400 });
  if (id === Number(auth.sub) && body.role && String(body.role).toLowerCase() !== "admin") {
    return NextResponse.json(
      { status: 400, message: "Tidak bisa menurunkan role akun sendiri" },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      role: body.role ?? undefined,
      email: body.email ?? undefined,
      gaji_total: body.gaji_total !== undefined ? Number(body.gaji_total) : undefined,
      rfid_id: body.rfid_id !== undefined ? (body.rfid_id ? String(body.rfid_id).trim() : null) : undefined,
      can_announce: typeof body.can_announce === "boolean" ? body.can_announce : undefined,
    },
  });

  return NextResponse.json({ status: 200, message: "User updated", data: sanitizeUser(updated) });
}
