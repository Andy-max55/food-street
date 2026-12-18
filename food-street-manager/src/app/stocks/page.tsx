import React from "react";
import { prisma } from "@/lib/prisma";
import { StocksClient, IngredientDTO, StockMovementDTO } from "@/components/StocksClient";

export const dynamic = "force-dynamic";

export default async function StocksPage() {
  const [ingredients, movements, settings] = await Promise.all([
    prisma.ingredient.findMany({
      include: {
        menuItems: {
          include: {
            menuItem: { select: { id: true, name: true, isAvailable: true } },
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.stockMovement.findMany({
      take: 40,
      orderBy: { createdAt: "desc" },
      include: {
        ingredient: { select: { name: true, unit: true } },
        staffUser: { select: { name: true } },
      },
    }),
    prisma.storeSettings.findUnique({ where: { id: "default" } }),
  ]);

  const formattedIngredients: IngredientDTO[] = ingredients.map((ing) => ({
    id: ing.id,
    name: ing.name,
    unit: ing.unit as "kg" | "pièces" | "L" | "portions",
    currentStock: ing.currentStock,
    minStockAlert: ing.minStockAlert,
    isEssential: ing.isEssential,
    isActive: ing.isActive,
    updatedAt: ing.updatedAt.toISOString(),
    linkedDishes: ing.menuItems.map((m) => ({
      id: m.menuItem.id,
      name: m.menuItem.name,
      isAvailable: m.menuItem.isAvailable,
      quantityRequired: m.quantityRequired,
      isCritical: m.isCritical,
    })),
  }));

  const formattedMovements: StockMovementDTO[] = movements.map((m) => ({
    id: m.id,
    ingredientName: m.ingredient.name,
    unit: m.ingredient.unit,
    type: m.type,
    quantityDelta: m.quantityDelta,
    reason: m.reason,
    staffName: m.staffUser?.name || "Système / Client Web",
    createdAt: m.createdAt.toISOString(),
  }));

  return (
    <StocksClient
      initialIngredients={formattedIngredients}
      initialMovements={formattedMovements}
      initialAutoDisable={settings?.autoDisableDishesOnStockout ?? true}
    />
  );
}
