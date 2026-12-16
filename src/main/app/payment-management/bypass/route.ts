import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const userId = Number(body.user_id);
  if (!userId) return NextResponse.json({ status: 400, message: "user_id wajib" }, { status: 400 });

  const created = await prisma.withdrawalBypass.create({
    data: {
      user_id: userId,
      admin_id: Number(auth.sub),
      admin_username: auth.username,
      bypass_token: crypto.randomBytes(16).toString("hex"),
      resign_date: body.resign_date ? new Date(String(body.resign_date)) : null,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
      is_active: true,
    },
  });

  return NextResponse.json({ status: 201, message: "Bypass pencairan diaktifkan", data: created }, { status: 201 });
}
