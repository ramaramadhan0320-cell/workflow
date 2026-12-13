import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin } from "@/lib/request-auth";
import { validateCustomModule } from "@/lib/custom-modules";
import { handlePrismaError } from "@/lib/prisma-error";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const modules = await prisma.customModule.findMany({ orderBy: { id: "asc" } });
  return NextResponse.json({ status: 200, data: modules });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });
  if (!isAdmin(auth)) return NextResponse.json({ status: 403, message: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const result = validateCustomModule(body);
  if ("error" in result) {
    return NextResponse.json({ status: 400, message: result.error }, { status: 400 });
  }

  try {
    const created = await prisma.customModule.create({ data: result });
    return NextResponse.json({ status: 201, message: "Modul berhasil ditambahkan", data: created }, { status: 201 });
  } catch (err) {
    return handlePrismaError(err);
  }
}
