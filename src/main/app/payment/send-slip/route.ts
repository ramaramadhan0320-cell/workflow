import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const filename = String(body.filename || `slip_${auth.username}_${Date.now()}.pdf`);

  const slip = await prisma.slipGaji.create({
    data: {
      user_id: Number(auth.sub),
      filename,
      status: "sent",
      sent_at: new Date(),
    },
  });

  return NextResponse.json({ status: 201, message: "Slip gaji terkirim", data: slip }, { status: 201 });
}
