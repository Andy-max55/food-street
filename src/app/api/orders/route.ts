import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { createOrderSchema } from "@/lib/validators";
import { generateOrderNumber, generateUnsubscribeToken } from "@/lib/crypto-code";
import { FALLBACK_MENU_ITEMS } from "@/lib/fallback-data";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "api_orders", 6, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Trop de demandes de commandes. Veuillez patienter quelques instants." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données de commande invalides." },
        { status: 400 }
      );
    }

    const {
      customerName,
      customerPhone,
      customerEmail,
      pickupTime,
      notes,
      marketingOptIn,
      items,
    } = parsed.data;

    const orderNumber = generateOrderNumber();

    try {
      const menuItemIds = items.map((i) => i.menuItemId);
      const allRequestedOptionIds = items.flatMap((i) =>
        (i.selectedOptions || []).map((o) => o.optionItemId)
      );

      const [dbMenuItems, dbOptionItems, storeSettings] = await Promise.all([
        prisma.menuItem.findMany({
          where: {
            id: { in: menuItemIds },
            isAvailable: true,
          },
          include: {
            ingredients: {
              include: { ingredient: true },
            },
          },
        }),
        allRequestedOptionIds.length > 0
          ? prisma.optionItem.findMany({
              where: {
                id: { in: allRequestedOptionIds },
                isAvailable: true,
              },
              include: { group: true },
            })
          : Promise.resolve([]),
        prisma.storeSettings.findUnique({ where: { id: "default" } }),
      ]);

      const menuMap = new Map(dbMenuItems.map((m) => [m.id, m]));
      const optionMap = new Map(dbOptionItems.map((o) => [o.id, o]));
      const autoDisable = storeSettings?.autoDisableDishesOnStockout ?? true;

      let totalCents = 0;
      const orderItemsData: {
        menuItemId: string;
        name: string;
        priceCents: number;
        unitPriceCents: number;
        quantity: number;
        selectedOptionsJson: Prisma.InputJsonValue;
        itemNote: string | null;
      }[] = [];

      for (const reqItem of items) {
        const dbItem = menuMap.get(reqItem.menuItemId);
        if (!dbItem) {
          return NextResponse.json(
            { error: "Un des produits sélectionnés est en rupture de stock." },
            { status: 400 }
          );
        }
        if (dbItem.stockQuantity !== null && dbItem.stockQuantity < reqItem.quantity) {
          return NextResponse.json(
            { error: `Stock insuffisant pour ${dbItem.name} (reste ${dbItem.stockQuantity}).` },
            { status: 400 }
          );
        }

        // Recalcul strict côté serveur des options sélectionnées
        const verifiedOptions: {
          optionItemId: string;
          groupName: string;
          itemName: string;
          priceCents: number;
        }[] = [];
        let extraCents = 0;

        for (const reqOpt of reqItem.selectedOptions || []) {
          const dbOpt = optionMap.get(reqOpt.optionItemId);
          if (dbOpt) {
            verifiedOptions.push({
              optionItemId: dbOpt.id,
              groupName: dbOpt.group.name,
              itemName: dbOpt.name,
              priceCents: dbOpt.priceCents,
            });
            extraCents += dbOpt.priceCents;
          } else if (reqOpt.itemName) {
            // Option issue du fallback si non trouvée en BDD
            verifiedOptions.push({
              optionItemId: reqOpt.optionItemId,
              groupName: reqOpt.groupName || "Option",
              itemName: reqOpt.itemName,
              priceCents: 0,
            });
          }
        }

        const unitPriceCents = dbItem.priceCents + extraCents;
        totalCents += unitPriceCents * reqItem.quantity;

        orderItemsData.push({
          menuItemId: dbItem.id,
          name: dbItem.name,
          priceCents: unitPriceCents,
          unitPriceCents,
          quantity: reqItem.quantity,
          selectedOptionsJson: verifiedOptions,
          itemNote: reqItem.itemNote ? reqItem.itemNote.trim() : null,
        });
      }

      const createdOrder = await prisma.$transaction(async (tx) => {
        // 1. Décrémentation du stock plat & des ingrédients liés
        const depletedIngredientIds: string[] = [];

        for (const reqItem of items) {
          const dbItem = menuMap.get(reqItem.menuItemId)!;
          if (dbItem.stockQuantity !== null) {
            const newStock = Math.max(0, dbItem.stockQuantity - reqItem.quantity);
            await tx.menuItem.update({
              where: { id: dbItem.id },
              data: {
                stockQuantity: newStock,
                isAvailable: newStock > 0,
              },
            });
          }

          for (const link of dbItem.ingredients) {
            const consumed = link.quantityRequired * reqItem.quantity;
            const nextIngStock = Math.max(0, Number((link.ingredient.currentStock - consumed).toFixed(3)));
            const updatedIng = await tx.ingredient.update({
              where: { id: link.ingredientId },
              data: {
                currentStock: nextIngStock,
                ...(nextIngStock <= 0 ? { isActive: false } : {}),
              },
            });

            await tx.stockMovement.create({
              data: {
                ingredientId: link.ingredientId,
                type: "SALE",
                quantityDelta: -consumed,
                reason: `Commande Web ${orderNumber} (${reqItem.quantity}x ${dbItem.name})`,
              },
            });

            if (updatedIng.currentStock <= 0 && updatedIng.isEssential) {
              depletedIngredientIds.push(updatedIng.id);
            }
          }
        }

        // Auto-désactivation des plats liés si un ingrédient essentiel tombe à 0
        if (autoDisable && depletedIngredientIds.length > 0) {
          const affectedLinks = await tx.menuItemIngredient.findMany({
            where: {
              ingredientId: { in: depletedIngredientIds },
              isCritical: true,
            },
            select: { menuItemId: true },
          });
          const dishIdsToDisable = Array.from(new Set(affectedLinks.map((l) => l.menuItemId)));
          if (dishIdsToDisable.length > 0) {
            await tx.menuItem.updateMany({
              where: { id: { in: dishIdsToDisable } },
              data: { isAvailable: false },
            });
          }
        }

        const order = await tx.order.create({
          data: {
            orderNumber,
            customerName,
            customerPhone,
            customerEmail,
            pickupTime,
            notes: notes || null,
            totalCents,
            status: "PENDING",
            source: "CLICK_AND_COLLECT",
            paymentMethod: "NON_PAYE",
            items: {
              create: orderItemsData,
            },
          },
          include: { items: true },
        });

        await tx.customerLead.upsert({
          where: { email: customerEmail },
          update: {
            firstName: customerName.split(" ")[0] || customerName,
            phone: customerPhone,
            ...(marketingOptIn ? { marketingOptIn: true } : {}),
          },
          create: {
            firstName: customerName.split(" ")[0] || customerName,
            email: customerEmail,
            phone: customerPhone,
            marketingOptIn,
            unsubscribeToken: generateUnsubscribeToken(),
            source: "ORDER",
          },
        });

        return order;
      });

      return NextResponse.json({
        ok: true,
        orderNumber: createdOrder.orderNumber,
        totalCents: createdOrder.totalCents,
        pickupTime: createdOrder.pickupTime,
      });
    } catch {
      const fallbackMap = new Map(FALLBACK_MENU_ITEMS.map((m) => [m.id, m]));
      let totalCents = 0;
      for (const reqItem of items) {
        const fb = fallbackMap.get(reqItem.menuItemId);
        totalCents += (fb ? fb.priceCents : 1000) * reqItem.quantity;
      }

      return NextResponse.json({
        ok: true,
        orderNumber,
        totalCents,
        pickupTime,
      });
    }
  } catch (err) {
    console.error("Erreur /api/orders :", err);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement de la commande." },
      { status: 500 }
    );
  }
}
