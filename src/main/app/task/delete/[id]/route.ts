import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forbidden, getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";
import { handlePrismaError } from "@/lib/prisma-error";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();
  if (!isAdmin(auth)) return forbidden();

  const { id } = await params;
  try {
    const task = await prisma.task.findUnique({ where: { id: Number(id) } });
    if (!task) {
      return NextResponse.json({ status: 404, message: "Task tidak ditemukan" }, { status: 404 });
    }

    const [payments, ledger] = await prisma.$transaction([
      prisma.payment.deleteMany({ where: { task_id: task.id } }),
      // Ledger rows created by a payment carry the task name in their label.
      prisma.report.deleteMany({
        where: {
          source_type: "sistem",
          nama_transaksi: { startsWith: `Pembayaran Task #${task.id}: ` },
        },
      }),
      prisma.task.delete({ where: { id: task.id } }),
    ]);

    return NextResponse.json({
      status: 200,
      message: `Task deleted (${payments.count} pembayaran, ${ledger.count} entri laporan ikut dihapus)`,
    });
  } catch (err) {
    return handlePrismaError(err);
  }
}
