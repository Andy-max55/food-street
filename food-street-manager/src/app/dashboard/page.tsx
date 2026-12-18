import React from "react";
import { prisma } from "@/lib/prisma";
import {
  DashboardClient,
  DashboardRawOrder,
  DashboardStockAlert,
} from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [orders, totalScans, leads, promos, ingredients] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 400,
      include: { items: true },
    }),
    prisma.scanEvent.count(),
    prisma.customerLead.findMany({ select: { marketingOptIn: true } }),
    prisma.promoCode.findMany({ select: { status: true } }),
    prisma.ingredient.findMany({
      orderBy: { currentStock: "asc" },
    }),
  ]);

  const formattedOrders: DashboardRawOrder[] = orders.map((o) => ({
    id: o.id,
    totalCents: o.totalCents,
    status: o.status,
    source: o.source,
    paymentMethod: o.paymentMethod,
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((it) => ({
      name: it.name,
      quantity: it.quantity,
      priceCents: it.priceCents,
      selectedOptions: Array.isArray(it.selectedOptionsJson)
        ? (it.selectedOptionsJson as {
            optionItemId: string;
            groupName: string;
            itemName: string;
            priceCents: number;
          }[])
        : [],
    })),
  }));

  const stockAlerts: DashboardStockAlert[] = ingredients
    .filter((i) => !i.isActive || i.currentStock <= 0 || i.currentStock <= i.minStockAlert)
    .map((i) => ({
      id: i.id,
      name: i.name,
      unit: i.unit,
      currentStock: i.currentStock,
      minStockAlert: i.minStockAlert,
      isOut: !i.isActive || i.currentStock <= 0,
    }));

  const optInLeads = leads.filter((l) => l.marketingOptIn).length;
  const activePromos = promos.filter((p) => p.status === "ACTIVE").length;
  const usedPromos = promos.filter((p) => p.status === "USED").length;

  return (
    <DashboardClient
      orders={formattedOrders}
      totalScans={totalScans}
      optInLeads={optInLeads}
      totalLeads={leads.length}
      activePromos={activePromos}
      usedPromos={usedPromos}
      stockAlerts={stockAlerts}
    />
  );
}
