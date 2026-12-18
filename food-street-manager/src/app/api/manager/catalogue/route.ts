import { NextRequest, NextResponse } from "next/server";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { upsertMenuItemSchema } from "@/lib/validators";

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
    const parsed = upsertMenuItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données produit invalides." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const effectiveAvailable =
      data.stockQuantity === 0 ? false : data.isAvailable;

    let item;
    if (data.id) {
      item = await prisma.menuItem.update({
        where: { id: data.id },
        data: {
          name: data.name,
          description: data.description,
          priceCents: data.priceCents,
          category: data.category,
          imageUrl: data.imageUrl,
          isPopular: data.isPopular,
          isVegetarian: data.isVegetarian,
          isSpicy: data.isSpicy,
          stockQuantity: data.stockQuantity,
          lowStockAlert: data.lowStockAlert,
          isAvailable: effectiveAvailable,
        },
      });
    } else {
      item = await prisma.menuItem.create({
        data: {
          name: data.name,
          description: data.description,
          priceCents: data.priceCents,
          category: data.category,
          imageUrl: data.imageUrl,
          isPopular: data.isPopular,
          isVegetarian: data.isVegetarian,
          isSpicy: data.isSpicy,
          stockQuantity: data.stockQuantity,
          lowStockAlert: data.lowStockAlert,
          isAvailable: effectiveAvailable,
        },
      });
    }

    return NextResponse.json({ ok: true, item });
  } catch (err) {
    console.error("Erreur POST /api/manager/catalogue :", err);
    return NextResponse.json(
      { error: "Impossible d'enregistrer l'article." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID produit manquant." }, { status: 400 });
  }

  try {
    await prisma.orderItem.deleteMany({ where: { menuItemId: id } });
    await prisma.menuItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Erreur DELETE /api/manager/catalogue :", err);
    return NextResponse.json(
      { error: "Impossible de supprimer ce produit." },
      { status: 500 }
    );
  }
}
