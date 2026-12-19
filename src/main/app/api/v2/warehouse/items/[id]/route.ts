import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { handlePrismaError } from "@/lib/prisma-error";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const hasName = body.item_name !== undefined;
  const hasColor = body.color_code !== undefined;
  const itemName = hasName ? String(body.item_name).trim() : undefined;
  const colorCode = hasColor ? String(body.color_code).trim().toLowerCase() : undefined;

  if (!hasName && !hasColor) {
    return NextResponse.json({ status: 400, message: "Tidak ada data yang diubah" }, { status: 400 });
  }
  if (hasName && !itemName) {
    return NextResponse.json({ status: 400, message: "Nama barang wajib diisi" }, { status: 400 });
  }
  if (hasColor && !colorCode) {
    return NextResponse.json({ status: 400, message: "Kode warna wajib diisi" }, { status: 400 });
  }

  try {
    const updated = await prisma.warehouseItem.update({
      where: { id: Number(id) },
      data: {
        ...(itemName !== undefined ? { item_name: itemName } : {}),
        ...(colorCode !== undefined ? { color_code: colorCode } : {}),
      },
    });
    return NextResponse.json({ status: 200, message: "Barang diperbarui", data: updated });
  } catch (err) {
    return handlePrismaError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const { id } = await params;
  try {
    await prisma.warehouseItem.delete({ where: { id: Number(id) } });
    return NextResponse.json({ status: 200, message: "Barang dihapus" });
  } catch (err) {
    return handlePrismaError(err);
  }
}
