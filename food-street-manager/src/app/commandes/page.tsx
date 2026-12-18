import React from "react";
import { prisma } from "@/lib/prisma";
import {
  CommandesKanbanClient,
  KanbanOrder,
  KanbanSelectedOption,
} from "@/components/CommandesKanbanClient";

export const dynamic = "force-dynamic";

export default async function CommandesPage() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { items: true },
  });

  const formatted: KanbanOrder[] = orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    pickupTime: o.pickupTime,
    notes: o.notes,
    totalCents: o.totalCents,
    status: o.status,
    source: o.source,
    paymentMethod: o.paymentMethod,
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((it) => ({
      id: it.id,
      name: it.name,
      quantity: it.quantity,
      priceCents: it.priceCents,
      selectedOptions: Array.isArray(it.selectedOptionsJson)
        ? (it.selectedOptionsJson as unknown as KanbanSelectedOption[])
        : [],
      itemNote: it.itemNote,
    })),
  }));

  return <CommandesKanbanClient initialOrders={formatted} />;
}
