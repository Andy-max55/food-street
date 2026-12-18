import { NextRequest, NextResponse } from "next/server";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createDeliverySchema } from "@/lib/validators";

/**
 * POST /api/manager/livraisons
 * Enregistre une livraison fournisseur :
 * - Crée SupplierDelivery + SupplierDeliveryItem
 * - Incrémente atomiquement currentStock et réactive isActive = true sur chaque Ingredient reçu
 * - Crée un StockMovement de type DELIVERY pour la traçabilité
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
    const parsed = createDeliverySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données de livraison invalides." },
        { status: 400 }
      );
    }

    const { supplierName, invoiceRef, totalCostCents, notes, items } = parsed.data;

    const createdDelivery = await prisma.$transaction(async (tx) => {
      const delivery = await tx.supplierDelivery.create({
        data: {
          supplierName,
          invoiceRef: invoiceRef || null,
          totalCostCents,
          notes: notes || null,
          items: {
            create: items.map((it) => ({
              ingredientId: it.ingredientId,
              quantityReceived: it.quantityReceived,
              unitCostCents: it.unitCostCents,
            })),
          },
        },
        include: {
          items: {
            include: {
              ingredient: { select: { name: true, unit: true } },
            },
          },
        },
      });

      for (const it of items) {
        await tx.ingredient.update({
          where: { id: it.ingredientId },
          data: {
            currentStock: { increment: it.quantityReceived },
            isActive: true,
          },
        });

        await tx.stockMovement.create({
          data: {
            ingredientId: it.ingredientId,
            type: "DELIVERY",
            quantityDelta: it.quantityReceived,
            reason: `Livraison ${supplierName}${invoiceRef ? ` (${invoiceRef})` : ""}`,
            staffUserId: session.sub,
          },
        });
      }

      return delivery;
    });

    return NextResponse.json({
      ok: true,
      delivery: createdDelivery,
    });
  } catch (err) {
    console.error("Erreur POST /api/manager/livraisons :", err);
    return NextResponse.json(
      { error: "Impossible d'enregistrer la livraison fournisseur." },
      { status: 500 }
    );
  }
}
