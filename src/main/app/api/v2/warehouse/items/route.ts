import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { handlePrismaError } from "@/lib/prisma-error";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const items = await prisma.warehouseItem.findMany({ orderBy: { id: "asc" } });
  return NextResponse.json({ status: 200, data: items });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const itemName = String(body.item_name || "").trim();
  const colorCode = String(body.color_code || "").trim().toLowerCase();
  const qty = Math.max(0, Number(body.qty || 0));

  if (!itemName || !colorCode) {
    return NextResponse.json({ status: 400, message: "Nama barang dan kode warna wajib diisi" }, { status: 400 });
  }

  try {
    const created = await prisma.warehouseItem.create({
      data: { item_name: itemName, color_code: colorCode, qty },
    });
    return NextResponse.json({ status: 201, message: "Barang ditambahkan", data: created }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err);
  }
}
