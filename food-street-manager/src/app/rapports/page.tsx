import React from "react";
import { prisma } from "@/lib/prisma";
import {
  CashSessionDTO,
  MonthlyDayRow,
  EstablishmentSummaryDTO,
  RapportsClient,
} from "@/components/RapportsClient";

export const dynamic = "force-dynamic";

export default async function RapportsPage() {
  const [
    sessions,
    orders,
    cancelledOrdersCount,
    usedPromoCount,
    deliveries,
    stockMovementsCount,
    reviews,
    leadsCount,
  ] = await Promise.all([
    prisma.cashRegisterSession.findMany({
      orderBy: { openedAt: "desc" },
      take: 30,
      include: {
        openedBy: { select: { name: true } },
        closedBy: { select: { name: true } },
      },
    }),
    prisma.order.findMany({
      where: { status: { not: "CANCELLED" } },
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        items: {
          include: {
            menuItem: { select: { category: true } },
          },
        },
      },
    }),
    prisma.order.count({ where: { status: "CANCELLED" } }),
    prisma.promoCode.count({ where: { status: "USED" } }),
    prisma.supplierDelivery.findMany({
      orderBy: { deliveryDate: "desc" },
      take: 30,
    }),
    prisma.stockMovement.count(),
    prisma.reviewFeedback.findMany(),
    prisma.customerLead.count(),
  ]);

  const formattedSessions: CashSessionDTO[] = sessions.map((s) => ({
    id: s.id,
    openedAt: s.openedAt.toISOString(),
    closedAt: s.closedAt ? s.closedAt.toISOString() : null,
    openingFloatCents: s.openingFloatCents,
    expectedCashCents: s.expectedCashCents,
    countedCashCents: s.countedCashCents,
    totalCardCents: s.totalCardCents,
    totalTicketRestoCents: s.totalTicketRestoCents,
    totalRevenueCents: s.totalRevenueCents,
    orderCount: s.orderCount,
    status: s.status,
    notes: s.notes,
    billetageJson: (s.billetageJson as Record<string, number> | null) || null,
    openedByName: s.openedBy.name,
    closedByName: s.closedBy?.name || null,
  }));

  const dayMap = new Map<string, MonthlyDayRow>();
  const categoryRevenueMap = new Map<string, { category: string; qty: number; revenueCents: number }>();

  for (const o of orders) {
    const dateKey = o.createdAt.toISOString().slice(0, 10);
    const cur = dayMap.get(dateKey) || {
      date: dateKey,
      ordersCount: 0,
      cashCents: 0,
      cardCents: 0,
      ticketRestoCents: 0,
      totalCents: 0,
    };
    cur.ordersCount += 1;
    cur.totalCents += o.totalCents;
    if (o.paymentMethod === "ESPECES") cur.cashCents += o.totalCents;
    if (o.paymentMethod === "CB") cur.cardCents += o.totalCents;
    if (o.paymentMethod === "TICKET_RESTO") cur.ticketRestoCents += o.totalCents;
    dayMap.set(dateKey, cur);

    for (const it of o.items) {
      const cat = it.menuItem?.category || "Autres";
      const cEntry = categoryRevenueMap.get(cat) || {
        category: cat,
        qty: 0,
        revenueCents: 0,
      };
      cEntry.qty += it.quantity;
      cEntry.revenueCents += it.quantity * it.priceCents;
      categoryRevenueMap.set(cat, cEntry);
    }
  }

  const monthlyRows = Array.from(dayMap.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const totalDeliveriesCostCents = deliveries.reduce(
    (s, d) => s + d.totalCostCents,
    0
  );
  const avgRating =
    reviews.length > 0
      ? Number(
          (
            reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
          ).toFixed(2)
        )
      : 4.9;

  const establishmentSummary: EstablishmentSummaryDTO = {
    totalRevenueCents: orders.reduce((s, o) => s + o.totalCents, 0),
    totalOrdersCount: orders.length,
    cancelledOrdersCount,
    usedPromoCount,
    totalDeliveriesCount: deliveries.length,
    totalDeliveriesCostCents,
    stockMovementsCount,
    reviewsCount: reviews.length,
    avgRating,
    leadsCount,
    categoryBreakdown: Array.from(categoryRevenueMap.values()).sort(
      (a, b) => b.revenueCents - a.revenueCents
    ),
  };

  return (
    <RapportsClient
      sessions={formattedSessions}
      monthlyRows={monthlyRows}
      establishmentSummary={establishmentSummary}
    />
  );
}
