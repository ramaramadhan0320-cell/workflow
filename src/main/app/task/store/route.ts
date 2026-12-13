import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const taskName = String(body.task_name || "").trim();
  if (!taskName) return NextResponse.json({ status: 400, message: "task_name wajib" }, { status: 400 });

  const created = await prisma.task.create({
    data: {
      task_name: taskName,
      consumer: body.consumer ? String(body.consumer) : null,
      status: body.status ? String(body.status) : "pending",
      date_entry: body.date_entry ? new Date(body.date_entry) : new Date(),
      note: body.note ? String(body.note) : null,
    },
  });

  return NextResponse.json({ status: 201, message: "Task created", data: created }, { status: 201 });
}
