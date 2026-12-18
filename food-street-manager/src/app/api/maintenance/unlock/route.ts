import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  getStaffSessionFromRequest,
  isManagerRole,
  MAINTENANCE_COOKIE_NAME,
  signMaintenanceJwt,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { unlockMaintenanceSchema } from "@/lib/validators";

/**
 * POST /api/maintenance/unlock
 * Double verrouillage de l'Espace Maintenance :
 * - Requiert une session MANAGER ou SUPER_ADMIN
 * - Vérifie MAINTENANCE_SECRET_KEY via crypto.timingSafeEqual (zéro attaque par timing)
 */
export async function POST(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  const rl = checkRateLimit(req, "api_maintenance_unlock", 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Trop de tentatives. Réessayez dans ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = unlockMaintenanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Code secret requis." },
        { status: 400 }
      );
    }

    const expectedKey = process.env.MAINTENANCE_SECRET_KEY || "FS-MAINT-91000-SECRET";
    const providedKey = parsed.data.secretKey;

    // Comparaison à temps constant avec crypto.timingSafeEqual via condensats SHA-256
    const expectedDigest = crypto.createHash("sha256").update(expectedKey).digest();
    const providedDigest = crypto.createHash("sha256").update(providedKey).digest();

    const isMatch = crypto.timingSafeEqual(expectedDigest, providedDigest);

    if (!isMatch) {
      return NextResponse.json(
        { error: "Code secret de maintenance invalide." },
        { status: 401 }
      );
    }

    const maintToken = await signMaintenanceJwt(session.sub);
    const response = NextResponse.json({ ok: true });

    response.cookies.set(MAINTENANCE_COOKIE_NAME, maintToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 2 * 60 * 60, // 2 heures
    });

    return response;
  } catch (err) {
    console.error("Erreur POST /api/maintenance/unlock :", err);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
