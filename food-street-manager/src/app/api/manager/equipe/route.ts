import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createStaffSchema, updateStaffSchema } from "@/lib/validators";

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
    const parsed = createStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const { name, email, password, pinCode, role } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 12);
    const pinCodeHash = await bcrypt.hash(pinCode, 12);

    const created = await prisma.staffUser.create({
      data: {
        name,
        email,
        passwordHash,
        pinCodeHash,
        role,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ ok: true, staff: created });
  } catch (err) {
    console.error("Erreur POST /api/manager/equipe :", err);
    return NextResponse.json(
      { error: "Impossible de créer ce compte (l'email existe peut-être déjà)." },
      { status: 400 }
    );
  }
}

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
    const parsed = updateStaffSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const { staffId, isActive, newPinCode } = parsed.data;
    const updateData: {
      isActive?: boolean;
      pinCodeHash?: string;
      failedLoginAttempts?: number;
      lockedUntil?: null;
    } = {};

    if (typeof isActive === "boolean") {
      updateData.isActive = isActive;
    }
    if (newPinCode) {
      updateData.pinCodeHash = await bcrypt.hash(newPinCode, 12);
      updateData.failedLoginAttempts = 0;
      updateData.lockedUntil = null;
    }

    const updated = await prisma.staffUser.update({
      where: { id: staffId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ ok: true, staff: updated });
  } catch (err) {
    console.error("Erreur PATCH /api/manager/equipe :", err);
    return NextResponse.json(
      { error: "Impossible de mettre à jour ce collaborateur." },
      { status: 500 }
    );
  }
}
