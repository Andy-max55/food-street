import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { staffLoginSchema } from "@/lib/validators";
import { STAFF_COOKIE_NAME, signStaffJwt } from "@/lib/auth";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const GENERIC_AUTH_ERROR =
  "Identifiants / Code PIN invalides ou compte temporairement verrouillé (15 min).";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "api_staff_login", 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Trop de tentatives. Réessayez dans ${rl.retryAfterSeconds} secondes.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = staffLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || GENERIC_AUTH_ERROR },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const staff = await prisma.staffUser.findUnique({
      where: { email: data.email },
    });

    if (!staff || !staff.isActive) {
      await bcrypt.compare(
        "dummy-secret",
        "$2b$12$eImiTXuWVxfM37uY4JANjQ==.............................."
      );
      return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 401 });
    }

    if (staff.lockedUntil && staff.lockedUntil.getTime() > Date.now()) {
      return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 401 });
    }

    let isValid = false;
    if (data.mode === "PASSWORD") {
      isValid = await bcrypt.compare(data.password, staff.passwordHash);
    } else {
      if (!staff.pinCodeHash) {
        return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 401 });
      }
      isValid = await bcrypt.compare(data.pinCode, staff.pinCodeHash);
    }

    if (!isValid) {
      const nextAttempts = staff.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;

      await prisma.staffUser.update({
        where: { id: staff.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null,
        },
      });

      return NextResponse.json({ error: GENERIC_AUTH_ERROR }, { status: 401 });
    }

    if (staff.failedLoginAttempts > 0 || staff.lockedUntil) {
      await prisma.staffUser.update({
        where: { id: staff.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });
    }

    const token = await signStaffJwt({
      sub: staff.id,
      email: staff.email,
      name: staff.name,
      role: staff.role,
    });

    const response = NextResponse.json({
      ok: true,
      staff: {
        id: staff.id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
      },
    });

    response.cookies.set(STAFF_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 12 * 60 * 60,
    });

    return response;
  } catch (err) {
    console.error("Erreur /api/auth/login :", err);
    return NextResponse.json({ error: "Erreur serveur interne." }, { status: 500 });
  }
}
