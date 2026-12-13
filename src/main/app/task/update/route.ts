import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return NextResponse.json({ status: 400, message: "Task id wajib" }, { status: 400 });

  const updated = await prisma.task.update({
    where: { id },
    data: {
      task_name: body.task_name ?? undefined,
      consumer: body.consumer ?? undefined,
      status: body.status ?? undefined,
      note: body.note ?? undefined,
    },
  });

  return NextResponse.json({ status: 200, message: "Task updated", data: updated });
}
