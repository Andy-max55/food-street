import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getStaffSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { posCreateOrderSchema, updateOrderStatusSchema } from "@/lib/validators";

/**
 * POST /api/pos/orders
 * Encaissement en Caisse (POS) :
 * - Recalcule strictement le total unitaire (plat + options sélectionnées) à partir des prix BDD
 * - Décrémente atomiquement stockQuantity et les ingrédients liés
 * - Si autoDisableDishesOnStockout est activé et qu'un ingrédient essentiel tombe à 0, désactive les plats liés
 * - Génère un numéro de ticket séquentiel du jour (#001-XXX)
 * - Rattache la commande à la CashRegisterSession ouverte et met à jour ses totaux
 */
export async function POST(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const rl = checkRateLimit(req, "api_pos_orders", 30, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = posCreateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Ticket invalide." },
        { status: 400 }
      );
    }

    const { customerName, source, paymentMethod, notes, items } = parsed.data;

    const menuItemIds = items.map((i) => i.menuItemId);
    const allOptionIds = items.flatMap((i) =>
      (i.selectedOptions || []).map((o) => o.optionItemId)
    );

    const [dbItems, dbOptionItems, storeSettings] = await Promise.all([
      prisma.menuItem.findMany({
        where: { id: { in: menuItemIds } },
        include: {
          ingredients: {
            include: { ingredient: true },
          },
        },
      }),
      allOptionIds.length > 0
        ? prisma.optionItem.findMany({
            where: { id: { in: allOptionIds }, isAvailable: true },
            include: { group: true },
          })
        : Promise.resolve([]),
      prisma.storeSettings.findUnique({ where: { id: "default" } }),
    ]);

    const itemMap = new Map(dbItems.map((m) => [m.id, m]));
    const optMap = new Map(dbOptionItems.map((o) => [o.id, o]));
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
      const dbItem = itemMap.get(reqItem.menuItemId);
      if (!dbItem || !dbItem.isAvailable) {
        return NextResponse.json(
          { error: `L'article ${dbItem?.name || "sélectionné"} n'est plus disponible.` },
          { status: 400 }
        );
      }
      if (dbItem.stockQuantity !== null && dbItem.stockQuantity < reqItem.quantity) {
        return NextResponse.json(
          { error: `Stock insuffisant pour ${dbItem.name} (reste ${dbItem.stockQuantity}).` },
          { status: 400 }
        );
      }

      const verifiedOptions: {
        optionItemId: string;
        groupName: string;
        itemName: string;
        priceCents: number;
      }[] = [];
      let extraCents = 0;

      for (const reqOpt of reqItem.selectedOptions || []) {
        const dbOpt = optMap.get(reqOpt.optionItemId);
        if (dbOpt) {
          verifiedOptions.push({
            optionItemId: dbOpt.id,
            groupName: dbOpt.group.name,
            itemName: dbOpt.name,
            priceCents: dbOpt.priceCents,
          });
          extraCents += dbOpt.priceCents;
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

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Numéro de ticket séquentiel du jour (#001-XXX)
      const todayCount = await tx.order.count({
        where: { createdAt: { gte: startOfToday } },
      });
      const seq = String(todayCount + 1).padStart(3, "0");
      const timeSuffix = String(Date.now()).slice(-3);
      const orderNumber = `#${seq}-${timeSuffix}`;

      // 2. Décrémenter les stocks des plats + ingrédients liés
      const depletedIngredientIds: string[] = [];

      for (const reqItem of items) {
        const dbItem = itemMap.get(reqItem.menuItemId)!;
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
          const nextIngStock = Math.max(
            0,
            Number((link.ingredient.currentStock - consumed).toFixed(3))
          );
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
              reason: `Vente POS ${orderNumber} (${reqItem.quantity}x ${dbItem.name})`,
              staffUserId: session.sub,
            },
          });

          if (updatedIng.currentStock <= 0 && updatedIng.isEssential) {
            depletedIngredientIds.push(updatedIng.id);
          }
        }
      }

      // Auto-désactivation des plats liés si un ingrédient essentiel atteint 0
      const autoDisabledDishes: string[] = [];
      if (autoDisable && depletedIngredientIds.length > 0) {
        const affectedLinks = await tx.menuItemIngredient.findMany({
          where: {
            ingredientId: { in: depletedIngredientIds },
            isCritical: true,
          },
          include: { menuItem: { select: { id: true, name: true } } },
        });
        const dishIds = Array.from(new Set(affectedLinks.map((l) => l.menuItemId)));
        if (dishIds.length > 0) {
          await tx.menuItem.updateMany({
            where: { id: { in: dishIds } },
            data: { isAvailable: false },
          });
          for (const l of affectedLinks) {
            if (!autoDisabledDishes.includes(l.menuItem.name)) {
              autoDisabledDishes.push(l.menuItem.name);
            }
          }
        }
      }

      // 3. Trouver la session de caisse ouverte
      const openSession = await tx.cashRegisterSession.findFirst({
        where: { status: "OPEN" },
        orderBy: { openedAt: "desc" },
      });

      // 4. Créer la commande POS
      const order = await tx.order.create({
        data: {
          orderNumber,
          customerName,
          customerPhone: "COMPTOIR",
          customerEmail: "pos@foodstreet-evry.fr",
          pickupTime: source === "POS_SUR_PLACE" ? "Sur place" : "À emporter",
          notes: notes || null,
          totalCents,
          status: "PREPARING",
          source,
          paymentMethod,
          cashierId: session.sub,
          cashSessionId: openSession?.id || null,
          items: {
            create: orderItemsData,
          },
        },
        include: { items: true },
      });

      // 5. Mettre à jour la session de caisse ouverte
      if (openSession) {
        await tx.cashRegisterSession.update({
          where: { id: openSession.id },
          data: {
            orderCount: { increment: 1 },
            totalRevenueCents: { increment: totalCents },
            ...(paymentMethod === "ESPECES"
              ? { expectedCashCents: { increment: totalCents } }
              : {}),
            ...(paymentMethod === "CB"
              ? { totalCardCents: { increment: totalCents } }
              : {}),
            ...(paymentMethod === "TICKET_RESTO"
              ? { totalTicketRestoCents: { increment: totalCents } }
              : {}),
          },
        });
      }

      return { order, autoDisabledDishes };
    });

    return NextResponse.json({
      ok: true,
      order: result.order,
      autoDisabledDishes: result.autoDisabledDishes,
    });
  } catch (err) {
    console.error("Erreur POST /api/pos/orders :", err);
    return NextResponse.json(
      { error: "Erreur lors de l'encaissement de la commande." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/pos/orders
 * Changement de statut dans le Kanban /commandes (PENDING -> PREPARING -> READY -> COMPLETED).
 */
export async function PATCH(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const { orderId, status, paymentMethod } = parsed.data;

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(paymentMethod ? { paymentMethod } : {}),
      },
      include: { items: true },
    });

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    console.error("Erreur PATCH /api/pos/orders :", err);
    return NextResponse.json(
      { error: "Impossible de mettre à jour la commande." },
      { status: 500 }
    );
  }
}
