import { NextRequest, NextResponse } from "next/server";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { closeCashSessionSchema, openCashSessionSchema } from "@/lib/validators";

/**
 * POST /api/manager/cash-session
 * Ouvre une nouvelle session de caisse (fond de caisse).
 */
export async function POST(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = openCashSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const existingOpen = await prisma.cashRegisterSession.findFirst({
      where: { status: "OPEN" },
    });

    if (existingOpen) {
      return NextResponse.json(
        { error: "Une session de caisse est déjà ouverte. Clôturez-la avant d'en ouvrir une nouvelle." },
        { status: 409 }
      );
    }

    const created = await prisma.cashRegisterSession.create({
      data: {
        openedById: session.sub,
        openingFloatCents: parsed.data.openingFloatCents,
        expectedCashCents: parsed.data.openingFloatCents,
        status: "OPEN",
        notes: parsed.data.notes || null,
      },
      include: {
        openedBy: { select: { name: true } },
      },
    });

    return NextResponse.json({ ok: true, cashSession: created });
  } catch (err) {
    console.error("Erreur POST /api/manager/cash-session :", err);
    return NextResponse.json(
      { error: "Impossible d'ouvrir la session de caisse." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/manager/cash-session
 * Clôture (Z de Caisse) la session ouverte avec comptage d'espèces réel.
 */
export async function PATCH(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = closeCashSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const { sessionId, countedCashCents, notes, billetageJson } = parsed.data;

    const updated = await prisma.cashRegisterSession.update({
      where: { id: sessionId },
      data: {
        status: "CLOSED",
        closedById: session.sub,
        closedAt: new Date(),
        countedCashCents,
        notes: notes || undefined,
        ...(billetageJson ? { billetageJson } : {}),
      },
      include: {
        openedBy: { select: { name: true } },
        closedBy: { select: { name: true } },
      },
    });

    return NextResponse.json({ ok: true, cashSession: updated });
  } catch (err) {
    console.error("Erreur PATCH /api/manager/cash-session :", err);
    return NextResponse.json(
      { error: "Impossible de clôturer la session de caisse." },
      { status: 500 }
    );
  }
}
