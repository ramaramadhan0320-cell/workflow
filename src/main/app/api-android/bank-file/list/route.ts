import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthFromRequest, isAdmin, unauthorized } from "@/lib/request-auth";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return unauthorized();

  const where = isAdmin(auth) ? {} : { uploaded_by: Number(auth.sub) };
  const files = await prisma.bankFile.findMany({ where, orderBy: { created_at: "desc" }, take: 100 });
  return NextResponse.json({
    status: 200,
    data: files.map((f) => ({
      id: f.id,
      original_name: f.original_name,
      storage_key: f.storage_key,
      mime_type: f.mime_type,
      file_size: Number(f.file_size),
      created_at: f.created_at,
    })),
  });
}
