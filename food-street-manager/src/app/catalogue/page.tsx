import React from "react";
import { prisma } from "@/lib/prisma";
import { CatalogueClient, CatalogueItemDTO } from "@/components/CatalogueClient";

export const dynamic = "force-dynamic";

export default async function CataloguePage() {
  const items = await prisma.menuItem.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const formatted: CatalogueItemDTO[] = items.map((m) => ({
    id: m.id,
    name: m.name,
    description: m.description,
    priceCents: m.priceCents,
    category: m.category,
    imageUrl: m.imageUrl,
    isPopular: m.isPopular,
    isVegetarian: m.isVegetarian,
    isSpicy: m.isSpicy,
    stockQuantity: m.stockQuantity,
    lowStockAlert: m.lowStockAlert,
    isAvailable: m.isAvailable,
  }));

  return <CatalogueClient initialItems={formatted} />;
}
