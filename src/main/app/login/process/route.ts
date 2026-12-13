import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, signToken, verifyPassword, JWT_TTL } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`web_login:${ip}`, 5, 60_000)) {
    return NextResponse.json(
      { status: 429, message: "Terlalu banyak percobaan login. Coba lagi dalam 1 menit." },
      { status: 429 }
    );
  }
  const contentType = req.headers.get("content-type") || "";
  let username = "";
  let password = "";

  if (contentType.includes("application/json")) {
    const body = await req.json().catch(() => ({}));
    username = String(body.username || "").trim();
    password = String(body.password || "");
  } else {
    const form = await req.formData();
    username = String(form.get("username") || "").trim();
    password = String(form.get("password") || "");
  }

  if (!username || !password) {
    return NextResponse.json(
      { status: 400, message: "Username dan password wajib diisi" },
      { status: 400 }
    );
  }

  const user = await prisma.user.findFirst({
    where: { username, deleted_at: null },
  });

  if (!user || !(await verifyPassword(password, user.password))) {
    return NextResponse.json(
      { status: 401, message: "Username atau password salah" },
      { status: 401 }
    );
  }

  const token = await signToken(user, "access");
  const res = NextResponse.json({
    status: 200,
    message: "Login berhasil",
    redirect: "/dashboard",
  });

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: JWT_TTL,
  });

  return res;
}
