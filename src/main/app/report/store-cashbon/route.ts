import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forbidden, getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();
  if (!isAdmin(auth)) return forbidden();

  const body = await req.json().catch(() => ({}));
  const nominal = Number(body.nominal || 0);
  if (nominal <= 0) return NextResponse.json({ status: 400, message: "nominal harus > 0" }, { status: 400 });

  const created = await prisma.cashbon.create({
    data: {
      user_id: Number(body.user_id || auth.sub),
      tanggal: body.tanggal ? new Date(body.tanggal) : new Date(),
      nominal,
    },
  });

  return NextResponse.json({ status: 201, data: created }, { status: 201 });
}
