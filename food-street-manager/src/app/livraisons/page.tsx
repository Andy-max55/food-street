import React from "react";
import { prisma } from "@/lib/prisma";
import {
  LivraisonsClient,
  DeliveryDTO,
  DeliveryIngredientOption,
} from "@/components/LivraisonsClient";

export const dynamic = "force-dynamic";

export default async function LivraisonsPage() {
  const [deliveries, ingredients] = await Promise.all([
    prisma.supplierDelivery.findMany({
      orderBy: { deliveryDate: "desc" },
      take: 30,
      include: {
        items: {
          include: {
            ingredient: { select: { name: true, unit: true } },
          },
        },
      },
    }),
    prisma.ingredient.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, unit: true, currentStock: true },
    }),
  ]);

  const formattedDeliveries: DeliveryDTO[] = deliveries.map((d) => ({
    id: d.id,
    supplierName: d.supplierName,
    deliveryDate: d.deliveryDate.toISOString(),
    invoiceRef: d.invoiceRef,
    totalCostCents: d.totalCostCents,
    notes: d.notes,
    items: d.items.map((it) => ({
      id: it.id,
      ingredientName: it.ingredient.name,
      unit: it.ingredient.unit,
      quantityReceived: it.quantityReceived,
      unitCostCents: it.unitCostCents,
    })),
  }));

  const ingredientOptions: DeliveryIngredientOption[] = ingredients.map((i) => ({
    id: i.id,
    name: i.name,
    unit: i.unit,
    currentStock: i.currentStock,
  }));

  return (
    <LivraisonsClient
      initialDeliveries={formattedDeliveries}
      ingredients={ingredientOptions}
    />
  );
}
