import React from "react";
import { prisma } from "@/lib/prisma";
import { FALLBACK_PROMOTION_CONFIG } from "@/lib/fallback-data";
import { ReviewFunnelClient } from "@/components/ReviewFunnelClient";

export const dynamic = "force-dynamic";

async function recordScanAndGetPromotion() {
  try {
    await prisma.scanEvent.create({
      data: { source: "QR_AVIS" },
    });

    const promo = await prisma.promotionConfig.findFirst({
      where: { isActive: true },
    });

    return promo || FALLBACK_PROMOTION_CONFIG;
  } catch {
    return FALLBACK_PROMOTION_CONFIG;
  }
}

export default async function AvisPage() {
  const promotion = await recordScanAndGetPromotion();

  return (
    <div className="min-h-screen bg-[#FBFBF9] text-[#18181B] py-10 sm:py-16 px-4">
      <ReviewFunnelClient
        promotion={{
          title: promotion.title,
          subtitle: promotion.subtitle,
          description: promotion.description,
          promoType: promotion.promoType,
          prizeLabel: promotion.prizeLabel,
          googleReviewUrl: promotion.googleReviewUrl,
        }}
      />
    </div>
  );
}
