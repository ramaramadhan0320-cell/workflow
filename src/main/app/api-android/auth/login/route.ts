import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sanitizeUser, signToken, verifyPassword } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`android_login:${ip}`, 5, 60_000)) {
    return NextResponse.json(
      { status: 429, message: "Terlalu banyak percobaan login. Silakan coba lagi nanti." },
      { status: 429 }
    );
  }
  const body = await req.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  const password = String(body.password || "");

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

  if (!user.secret_key) {
    const newSecretKey = crypto.randomBytes(16).toString("hex");
    await prisma.user.update({
      where: { id: user.id },
      data: { secret_key: newSecretKey },
    });
  }

  const [token, refreshToken] = await Promise.all([
    signToken(user, "access"),
    signToken(user, "refresh"),
  ]);

  const safeUser = sanitizeUser(user);

  return NextResponse.json({
    status: 200,
    message: "Login berhasil",
    token,
    refresh_token: refreshToken,
    user: safeUser,
    data: safeUser,
  });
}
