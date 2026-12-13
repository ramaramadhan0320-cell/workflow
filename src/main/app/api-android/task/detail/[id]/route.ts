import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest } from "@/lib/request-auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const taskId = Number(id);
  const [task, payments] = await Promise.all([
    prisma.task.findUnique({ where: { id: taskId } }),
    prisma.payment.findMany({ where: { task_id: taskId }, orderBy: { id: "desc" } }),
  ]);

  if (!task) return NextResponse.json({ status: 404, message: "Task tidak ditemukan" }, { status: 404 });
  return NextResponse.json({ status: 200, data: { ...task, payments } });
}
