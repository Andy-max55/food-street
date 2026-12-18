import React from "react";
import Link from "next/link";
import { ShoppingBag, Clock, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { FALLBACK_MENU_ITEMS, FallbackMenuItem } from "@/lib/fallback-data";
import { MenuInteractive } from "@/components/MenuInteractive";

export const dynamic = "force-dynamic";

async function getMenuPageData(trackQr: boolean) {
  try {
    if (trackQr) {
      await prisma.scanEvent.create({
        data: { source: "QR_MENU" },
      });
    }
    const items = await prisma.menuItem.findMany({
      where: {
        isAvailable: true,
        OR: [{ stockQuantity: null }, { stockQuantity: { gt: 0 } }],
      },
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
    return (items.length > 0 ? items : FALLBACK_MENU_ITEMS) as FallbackMenuItem[];
  } catch {
    return FALLBACK_MENU_ITEMS;
  }
}

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ qr?: string }>;
}) {
  const sp = await searchParams;
  const items = await getMenuPageData(sp?.qr === "1");

  return (
    <div className="relative min-h-screen bg-[#FBFBF9] text-[#18181B] py-10 sm:py-14 overflow-hidden">
      {/* Auras ambiantes subtiles */}
      <div
        className="pointer-events-none absolute top-10 -left-24 w-[440px] h-[440px] rounded-full bg-[#FDE68A]/20 blur-[120px] animate-aura-slow"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-64 right-0 w-[480px] h-[480px] rounded-full bg-[#FCA5A5]/15 blur-[120px] animate-aura-slow"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        {/* En-tête Apple Liquid Glass */}
        <div className="p-7 sm:p-10 rounded-3xl apple-glass flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C8232C]">
              Carte Officielle • 100% Halal
            </span>
            <h1 className="font-sans font-bold text-3xl sm:text-5xl tracking-[-0.03em] text-[#18181B]">
              Nos recettes{" "}
              <span className="font-serif italic font-normal text-[#C8232C]">
                faites minute
              </span>
            </h1>
            <p className="text-sm text-[#6B6B68] max-w-xl leading-relaxed">
              Cliquez sur un plat pour lire sa description complète, ou appuyez sur <code className="text-[#18181B] font-semibold">+</code> pour l&apos;ajouter à votre commande Click &amp; Collect.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="px-4 py-3 rounded-2xl apple-glass-pill text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-[#18181B] font-semibold">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span>Ouvert 7j/7 • 11h00 – 22h00</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#6B6B68]">
                <MapPin className="w-3.5 h-3.5 text-[#C8232C]" />
                <span>14 Pl. du 19 Mars 1962, Évry</span>
              </div>
            </div>

            <Link
              href="/commander"
              className="px-6 py-3.5 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.2)]"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Finaliser ma commande</span>
            </Link>
          </div>
        </div>

        <MenuInteractive items={items} layoutIdPrefix="menu-page" />
      </div>
    </div>
  );
}
