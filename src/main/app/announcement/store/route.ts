import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const title = String(body.title || "").trim();
  const content = String(body.content || "").trim();
  if (!title || !content) {
    return NextResponse.json({ status: 400, message: "title dan content wajib" }, { status: 400 });
  }

  const created = await prisma.announcement.create({
    data: {
      user_id: Number(auth.sub),
      title,
      content,
      status: isAdmin(auth) ? "approved" : "pending",
    },
  });

  return NextResponse.json({ status: 201, data: created }, { status: 201 });
}
