import React from "react";
import { prisma } from "@/lib/prisma";
import { MarketingClient, MarketingDataDTO } from "@/components/MarketingClient";

export const dynamic = "force-dynamic";

export default async function MarketingPage() {
  const [promotion, miniGames, leads, feedbacks] = await Promise.all([
    prisma.promotionConfig.findFirst(),
    prisma.miniGameConfig.findMany({ orderBy: { slug: "asc" } }),
    prisma.customerLead.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.reviewFeedback.findMany({
      where: { rating: { lte: 3 } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const data: MarketingDataDTO = {
    promotion: promotion
      ? {
          title: promotion.title,
          subtitle: promotion.subtitle,
          description: promotion.description,
          promoType: promotion.promoType,
          prizeLabel: promotion.prizeLabel,
          googleReviewUrl: promotion.googleReviewUrl,
          isActive: promotion.isActive,
        }
      : {
          title: "Grand Tirage du Mois Food Street Évry",
          subtitle: "14 Place du 19 Mars 1962 — Gare de Bras de Fer (RER D)",
          description:
            "Partagez votre avis sur nos Pizzas, Cheese Naans ou Roll'Wichs en 30 secondes et recevez votre code promo immédiat !",
          promoType: "MONTHLY_RAFFLE",
          prizeLabel: "1 Menu Roll'Wich ou 1 Pizza Senior offerte chaque semaine",
          googleReviewUrl:
            "https://search.google.com/local/writereview?placeid=ChIJVVa6fbDg5UcRfgep4aZ7ID4",
          isActive: true,
        },
    miniGames: miniGames.map((g) => ({
      id: g.id,
      slug: g.slug as MarketingDataDTO["miniGames"][0]["slug"],
      name: g.name,
      description: g.description,
      isActive: g.isActive,
      cooldownDays: g.cooldownDays,
      prizesJson: Array.isArray(g.prizesJson)
        ? (g.prizesJson as MarketingDataDTO["miniGames"][0]["prizesJson"])
        : [],
    })),
    leads: leads.map((l) => ({
      id: l.id,
      firstName: l.firstName,
      email: l.email,
      phone: l.phone,
      marketingOptIn: l.marketingOptIn,
      source: l.source,
      createdAt: l.createdAt.toISOString(),
    })),
    privateFeedbacks: feedbacks.map((f) => ({
      id: f.id,
      rating: f.rating,
      comment: f.comment,
      customerEmail: f.customerEmail,
      createdAt: f.createdAt.toISOString(),
    })),
  };

  return <MarketingClient data={data} />;
}
