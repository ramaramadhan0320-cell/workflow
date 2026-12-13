import { NextResponse } from "next/server";

export function handlePrismaError(err: unknown) {
  const code = (err as { code?: string })?.code;
  if (code === "P2002") {
    return NextResponse.json({ status: 409, message: "Data sudah ada (duplikat)" }, { status: 409 });
  }
  if (code === "P2025") {
    return NextResponse.json({ status: 404, message: "Data tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ status: 500, message: "Internal server error" }, { status: 500 });
}
