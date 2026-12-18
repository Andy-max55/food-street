import React from "react";
import { prisma } from "@/lib/prisma";
import { PosClient, PosMenuItem } from "@/components/PosClient";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const items = await prisma.menuItem.findMany({
    include: {
      optionGroups: {
        orderBy: { sortOrder: "asc" },
        include: {
          items: {
            where: { isAvailable: true },
            orderBy: { priceCents: "asc" },
          },
        },
      },
    },
    orderBy: [{ category: "asc" }, { isPopular: "desc" }],
  });

  const formatted: PosMenuItem[] = items.map((m) => ({
    id: m.id,
    name: m.name,
    description: m.description,
    priceCents: m.priceCents,
    category: m.category,
    imageUrl: m.imageUrl,
    stockQuantity: m.stockQuantity,
    lowStockAlert: m.lowStockAlert,
    isAvailable: m.isAvailable,
    optionGroups: m.optionGroups.map((g) => ({
      id: g.id,
      name: g.name,
      type: g.type,
      isRequired: g.isRequired,
      maxSelections: g.maxSelections,
      items: g.items.map((it) => ({
        id: it.id,
        name: it.name,
        priceCents: it.priceCents,
        isAvailable: it.isAvailable,
      })),
    })),
  }));

  return <PosClient initialItems={formatted} />;
}
