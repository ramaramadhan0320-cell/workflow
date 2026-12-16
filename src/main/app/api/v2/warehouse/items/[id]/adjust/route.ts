import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const itemId = Number(id);
  const body = await req.json().catch(() => ({}));
  const delta = Number(body.delta);

  if (!Number.isInteger(delta) || delta === 0) {
    return NextResponse.json({ status: 400, message: "delta harus bilangan bulat bukan 0" }, { status: 400 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const item = await tx.warehouseItem.findUnique({ where: { id: itemId } });
    if (!item) return { status: 404 as const, message: "Barang tidak ditemukan" };
    if (item.qty + delta < 0) return { status: 400 as const, message: "Stok tidak boleh kurang dari 0" };

    const updated = await tx.warehouseItem.update({
      where: { id: itemId },
      data: { qty: { increment: delta } },
    });
    await tx.warehouseStockLog.create({
      data: {
        item_id: itemId,
        user_id: Number(auth.sub),
        change_amount: delta,
        source: "manual",
        detected_color: item.color_code,
      },
    });
    return { status: 200 as const, data: updated };
  });

  if (result.status !== 200) {
    return NextResponse.json({ status: result.status, message: result.message }, { status: result.status });
  }
  return NextResponse.json({ status: 200, message: "Stok diperbarui", data: result.data });
}
