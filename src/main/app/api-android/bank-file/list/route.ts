import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import { getAuthFromRequest } from "@/lib/request-auth";
import { getBankUploadDir } from "@/lib/files";

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  const bankDir = getBankUploadDir();
  await fs.mkdir(bankDir, { recursive: true });
  const files = await fs.readdir(bankDir);
  return NextResponse.json({ status: 200, data: files });
}
