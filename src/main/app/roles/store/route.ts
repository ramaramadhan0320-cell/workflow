import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin, VALID_ROLES } from "@/lib/request-auth";
import { hashPassword, sanitizeUser } from "@/lib/auth";
import { handlePrismaError } from "@/lib/prisma-error";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  const password = String(body.password || "");
  const role = String(body.role || "karyawan").toLowerCase();
  if (!username || password.length < 6) {
    return NextResponse.json({ status: 400, message: "Username & password (min 6 char) wajib" }, { status: 400 });
  }
  if (!VALID_ROLES.has(role)) {
    return NextResponse.json({ status: 400, message: "Role harus admin, owner, atau karyawan" }, { status: 400 });
  }

  try {
    const created = await prisma.user.create({
      data: {
        username,
        password: await hashPassword(password),
        email: body.email ? String(body.email).trim() : null,
        role,
        gaji_total: body.gaji_total ? Number(body.gaji_total) : 0,
        rfid_id: body.rfid_id ? String(body.rfid_id).trim() : null,
        secret_key: crypto.randomBytes(16).toString("hex"),
      },
    });
    return NextResponse.json({ status: 201, message: "User created", data: sanitizeUser(created) }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err);
  }
}
