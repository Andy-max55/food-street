import { NextRequest, NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validatePromoCodeSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const rawCode = req.nextUrl.searchParams.get("code") || "";
  const parsed = validatePromoCodeSchema.safeParse({ code: rawCode });
  if (!parsed.success) {
    return NextResponse.json({ error: "Format de code invalide." }, { status: 400 });
  }

  const promo = await prisma.promoCode.findUnique({
    where: { code: parsed.data.code },
  });

  if (!promo) {
    return NextResponse.json({ error: "Code promo introuvable." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, promo });
}

export async function POST(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = validatePromoCodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Format de code invalide." }, { status: 400 });
    }

    const { code } = parsed.data;
    const now = new Date();

    const txResult = await prisma.$transaction(async (tx) => {
      const existing = await tx.promoCode.findUnique({ where: { code } });
      if (!existing) return { status: "NOT_FOUND" as const, promo: null };
      if (existing.status === "USED") return { status: "ALREADY_USED" as const, promo: existing };
      if (existing.status === "EXPIRED" || existing.expiresAt.getTime() < now.getTime()) {
        return { status: "EXPIRED" as const, promo: existing };
      }

      const updated = await tx.promoCode.updateMany({
        where: { id: existing.id, status: "ACTIVE" },
        data: { status: "USED", usedAt: now },
      });

      if (updated.count === 0) {
        return { status: "ALREADY_USED" as const, promo: existing };
      }

      const fresh = await tx.promoCode.findUnique({ where: { id: existing.id } });
      return { status: "VALIDATED" as const, promo: fresh };
    });

    if (txResult.status === "NOT_FOUND") {
      return NextResponse.json({ error: "Code introuvable." }, { status: 404 });
    }
    if (txResult.status === "ALREADY_USED") {
      return NextResponse.json(
        { error: "Ce code a déjà été utilisé.", promo: txResult.promo },
        { status: 409 }
      );
    }
    if (txResult.status === "EXPIRED") {
      return NextResponse.json(
        { error: "Ce code est expiré.", promo: txResult.promo },
        { status: 410 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Code validé et consommé en caisse !",
      promo: txResult.promo,
    });
  } catch (err) {
    console.error("Erreur POST /api/pos/promocodes :", err);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
