import { NextRequest, NextResponse } from "next/server";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  upsertIngredientSchema,
  inventoryCountBatchSchema,
  toggleStoreSettingSchema,
} from "@/lib/validators";

/**
 * Helper qui synchronise la disponibilité des plats en fonction des ingrédients essentiels
 * lorsque `autoDisableDishesOnStockout` est activé.
 */
async function syncDishAvailabilityOnIngredientChange() {
  const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
  const autoDisable = settings?.autoDisableDishesOnStockout ?? true;
  if (!autoDisable) {
    return { disabledDishes: [] as string[] };
  }

  // Trouver tous les ingrédients essentiels en rupture (<= 0 ou isActive = false)
  const outIngredients = await prisma.ingredient.findMany({
    where: {
      isEssential: true,
      OR: [{ currentStock: { lte: 0 } }, { isActive: false }],
    },
    select: { id: true },
  });

  const outIds = outIngredients.map((i) => i.id);
  if (outIds.length === 0) {
    return { disabledDishes: [] as string[] };
  }

  const affectedLinks = await prisma.menuItemIngredient.findMany({
    where: {
      ingredientId: { in: outIds },
      isCritical: true,
    },
    include: {
      menuItem: { select: { id: true, name: true, isAvailable: true } },
    },
  });

  const dishesToDisableIds: string[] = [];
  const disabledNames: string[] = [];

  for (const link of affectedLinks) {
    if (link.menuItem.isAvailable && !dishesToDisableIds.includes(link.menuItem.id)) {
      dishesToDisableIds.push(link.menuItem.id);
      disabledNames.push(link.menuItem.name);
    }
  }

  if (dishesToDisableIds.length > 0) {
    await prisma.menuItem.updateMany({
      where: { id: { in: dishesToDisableIds } },
      data: { isAvailable: false },
    });
  }

  return { disabledDishes: disabledNames };
}

/**
 * POST /api/manager/stocks
 * Création ou mise à jour d'un ingrédient (stock, seuil, statut actif/inactif).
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
    const parsed = upsertIngredientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données ingrédient invalides." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const effectiveActive = data.currentStock <= 0 ? false : data.isActive;

    let ingredient;
    if (data.id) {
      const prev = await prisma.ingredient.findUnique({ where: { id: data.id } });
      ingredient = await prisma.ingredient.update({
        where: { id: data.id },
        data: {
          name: data.name,
          unit: data.unit,
          currentStock: data.currentStock,
          minStockAlert: data.minStockAlert,
          isEssential: data.isEssential,
          isActive: effectiveActive,
        },
      });

      if (prev && prev.currentStock !== data.currentStock) {
        const delta = Number((data.currentStock - prev.currentStock).toFixed(3));
        await prisma.stockMovement.create({
          data: {
            ingredientId: ingredient.id,
            type: "INVENTORY_COUNT",
            quantityDelta: delta,
            reason: "Ajustement manuel stock gérant",
            staffUserId: session.sub,
          },
        });
      }
    } else {
      ingredient = await prisma.ingredient.create({
        data: {
          name: data.name,
          unit: data.unit,
          currentStock: data.currentStock,
          minStockAlert: data.minStockAlert,
          isEssential: data.isEssential,
          isActive: effectiveActive,
        },
      });
    }

    const { disabledDishes } = await syncDishAvailabilityOnIngredientChange();

    return NextResponse.json({
      ok: true,
      ingredient,
      disabledDishes,
    });
  } catch (err) {
    console.error("Erreur POST /api/manager/stocks :", err);
    return NextResponse.json(
      { error: "Impossible d'enregistrer l'ingrédient." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/manager/stocks
 * Mode Inventaire : saisie groupée des stocks physiques comptés & enregistrement des écarts dans StockMovement.
 */
export async function PUT(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = inventoryCountBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Inventaire invalide." },
        { status: 400 }
      );
    }

    const { counts, reason } = parsed.data;
    const ingIds = counts.map((c) => c.ingredientId);
    const dbIngredients = await prisma.ingredient.findMany({
      where: { id: { in: ingIds } },
    });
    const ingMap = new Map(dbIngredients.map((i) => [i.id, i]));

    await prisma.$transaction(async (tx) => {
      for (const row of counts) {
        const current = ingMap.get(row.ingredientId);
        if (!current) continue;
        const delta = Number((row.countedStock - current.currentStock).toFixed(3));
        await tx.ingredient.update({
          where: { id: current.id },
          data: {
            currentStock: row.countedStock,
            isActive: row.countedStock > 0,
          },
        });
        if (Math.abs(delta) > 0.0001) {
          await tx.stockMovement.create({
            data: {
              ingredientId: current.id,
              type: "INVENTORY_COUNT",
              quantityDelta: delta,
              reason: `${reason} (Théorique: ${current.currentStock} -> Compté: ${row.countedStock})`,
              staffUserId: session.sub,
            },
          });
        }
      }
    });

    const { disabledDishes } = await syncDishAvailabilityOnIngredientChange();

    return NextResponse.json({
      ok: true,
      disabledDishes,
    });
  } catch (err) {
    console.error("Erreur PUT /api/manager/stocks :", err);
    return NextResponse.json(
      { error: "Erreur lors de la validation de l'inventaire." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/manager/stocks
 * Interrupteur global `autoDisableDishesOnStockout` dans StoreSettings.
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
    const parsed = toggleStoreSettingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Paramètre invalide." }, { status: 400 });
    }

    const settings = await prisma.storeSettings.upsert({
      where: { id: "default" },
      update: {
        autoDisableDishesOnStockout: parsed.data.autoDisableDishesOnStockout,
      },
      create: {
        id: "default",
        autoDisableDishesOnStockout: parsed.data.autoDisableDishesOnStockout,
      },
    });

    let disabledDishes: string[] = [];
    if (settings.autoDisableDishesOnStockout) {
      const res = await syncDishAvailabilityOnIngredientChange();
      disabledDishes = res.disabledDishes;
    }

    return NextResponse.json({
      ok: true,
      settings,
      disabledDishes,
    });
  } catch (err) {
    console.error("Erreur PATCH /api/manager/stocks :", err);
    return NextResponse.json(
      { error: "Impossible de modifier ce paramètre." },
      { status: 500 }
    );
  }
}
