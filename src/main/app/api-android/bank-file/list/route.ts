import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getAuthFromRequest } from "@/lib/request-auth";

const BANK_DIR = path.join(process.cwd(), "uploads", "bank-files");

export async function GET(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) return NextResponse.json({ status: 401, message: "Unauthorized" }, { status: 401 });

  await fs.mkdir(BANK_DIR, { recursive: true });
  const files = await fs.readdir(BANK_DIR);
  return NextResponse.json({ status: 200, data: files });
}
