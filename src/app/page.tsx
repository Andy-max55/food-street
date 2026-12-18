import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  FALLBACK_MENU_ITEMS,
  FALLBACK_PROMOTION_CONFIG,
  FallbackMenuItem,
} from "@/lib/fallback-data";
import { MenuInteractive } from "@/components/MenuInteractive";
import { ClubVipForm } from "@/components/ClubVipForm";
import { PromoBentoSection } from "@/components/PromoBentoSection";
import { HeroBentoGallery } from "@/components/HeroBentoGallery";
import { CulinaryMotionGallery } from "@/components/CulinaryMotionGallery";

export const dynamic = "force-dynamic";

async function getHomeData() {
  try {
    const [menuItems, promo, activeGamesCount] = await Promise.all([
      prisma.menuItem.findMany({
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
        orderBy: [{ isPopular: "desc" }, { createdAt: "asc" }],
      }),
      prisma.promotionConfig.findFirst({
        where: { isActive: true },
      }),
      prisma.miniGameConfig.count({
        where: { isActive: true },
      }),
    ]);

    return {
      menuItems: (menuItems.length > 0 ? menuItems : FALLBACK_MENU_ITEMS) as FallbackMenuItem[],
      promo: promo || FALLBACK_PROMOTION_CONFIG,
      hasActiveGames: activeGamesCount > 0,
    };
  } catch {
    return {
      menuItems: FALLBACK_MENU_ITEMS,
      promo: FALLBACK_PROMOTION_CONFIG,
      hasActiveGames: false,
    };
  }
}

export default async function HomePage() {
  const { menuItems, promo, hasActiveGames } = await getHomeData();

  return (
    <div className="relative bg-[#FBFBF9] text-[#18181B] overflow-hidden">
      {/* =====================================================================
          AURAS AMBIANTES SUBTILES EN ARRIÈRE-PLAN (POUR RENDRE LE VERRE APPLE VIVANT)
      ===================================================================== */}
      <div
        className="pointer-events-none absolute top-16 -left-32 w-[480px] h-[480px] rounded-full bg-[#FDE68A]/20 blur-[120px] animate-aura-slow"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-72 right-0 w-[520px] h-[520px] rounded-full bg-[#FCA5A5]/15 blur-[120px] animate-aura-slow"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-[1100px] left-1/3 w-[600px] h-[420px] rounded-full bg-[#E7E5E4]/40 blur-[120px]"
        aria-hidden="true"
      />

      {/* =====================================================================
          1. HERO SECTION APPLE LIQUID GLASS (AVEC GALERIE BENTO VIVANTE)
      ===================================================================== */}
      <section className="relative z-10 pt-8 pb-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Colonne gauche */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full apple-glass-pill text-xs sm:text-sm font-medium text-[#6B6B68]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-[#18181B] font-semibold">Ouvert 7j/7</span>
              <span>•</span>
              <span>11h00 – 22h00</span>
              <span>•</span>
              <span>Face RER D Bras de Fer</span>
            </div>

            <h1 className="font-sans font-bold text-4xl sm:text-6xl lg:text-[64px] tracking-[-0.03em] leading-[1.05] text-[#18181B]">
              Pizzas au four,{" "}
              <span className="font-serif italic font-normal text-[#C8232C] pr-1">
                Cheese Naans
              </span>{" "}
              &amp; Roll&apos;Wichs.
            </h1>

            <p className="text-base sm:text-lg text-[#6B6B68] max-w-xl leading-relaxed">
              Au 14 Place du 19 Mars 1962 à Évry-Courcouronnes. Une cuisine 100% Halal préparée minute : pâte à pizza pétrie chaque matin, naans au fromage filant et poulet Tandoori mariné.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/menu"
                className="px-7 py-3.5 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm inline-flex items-center gap-2 hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.22)]"
              >
                <span>Explorer la carte</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/avis"
                className="px-7 py-3.5 rounded-full apple-glass-pill hover:bg-white text-[#18181B] font-semibold text-sm hover:-translate-y-0.5 transition-all duration-300"
              >
                Laisser un avis
              </Link>

              <Link
                href="#contact"
                className="px-5 py-3.5 rounded-full apple-glass-pill hover:bg-white text-[#6B6B68] hover:text-[#18181B] font-medium text-sm hover:-translate-y-0.5 transition-all duration-300"
              >
                Contact &amp; Accès
              </Link>

              {hasActiveGames && (
                <Link
                  href="/jeux"
                  className="px-5 py-3.5 rounded-full apple-glass-pill text-[#C8232C] font-semibold text-sm hover:-translate-y-0.5 transition-all duration-300"
                >
                  Mini-Jeux ouverts
                </Link>
              )}
            </div>
          </div>

          {/* Colonne droite : Bento Soft avec vraies photos restaurant + plat qui alterne toutes les 3,5s */}
          <div className="lg:col-span-6">
            <HeroBentoGallery />
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. GALERIE CULINAIRE INTERACTIVE EN MOUVEMENT (REMPLACE LE MARQUEE TEXTE)
      ===================================================================== */}
      <CulinaryMotionGallery items={menuItems} />

      {/* =====================================================================
          3. PUB "AVIS GOOGLE & CADEAUX" ULTRA-INTERACTIVE + OFFRES BENTO
      ===================================================================== */}
      <PromoBentoSection
        promo={{
          title: promo.title,
          subtitle: promo.subtitle,
          description: promo.description,
          prizeLabel: promo.prizeLabel,
        }}
      />

      {/* =====================================================================
          4. LA CARTE INTERACTIVE APPLE GLASS (20 IMAGES 100% UNIQUES)
      ===================================================================== */}
      <section className="relative z-10 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6B68]">
                Notre Carte • 100% Halal
              </p>
              <h2 className="font-sans font-bold text-3xl sm:text-5xl tracking-[-0.03em] text-[#18181B] mt-1">
                Préparé{" "}
                <span className="font-serif italic font-normal text-[#C8232C]">
                  à la commande
                </span>
              </h2>
            </div>

            <Link
              href="/menu"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#18181B] hover:text-[#C8232C] transition-colors"
            >
              <span>Voir toute la carte ({menuItems.length} recettes)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <MenuInteractive items={menuItems} layoutIdPrefix="home" />
        </div>
      </section>

      {/* =====================================================================
          5. LES VRAIES PHOTOS DU RESTAURANT (DEVANTURE & SALLE GOOGLE MAPS)
      ===================================================================== */}
      <section className="relative z-10 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6B68]">
                Sur place &amp; À emporter
              </p>
              <h2 className="font-sans font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#18181B] mt-1">
                L&apos;adresse de{" "}
                <span className="font-serif italic font-normal text-[#C8232C]">
                  Bras de Fer
                </span>
              </h2>
            </div>
            <a
              href="https://www.google.com/maps/place/Food+street/@48.6225977,2.4509201,17z"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs sm:text-sm font-semibold text-[#C8232C] hover:underline"
            >
              Voir notre fiche Google Maps →
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              {
                src: "/images/food-street/devanture-food-street.jpg",
                label: "Devanture",
              },
              {
                src: "/images/food-street/salle-interieur-marbre.jpg",
                label: "Salle intérieure",
              },
              {
                src: "/images/food-street/salle-banquette-turquoise.jpg",
                label: "Espace salle",
              },
              {
                src: "/images/food-street/menu-board-pizzas.jpg",
                label: "Tableau Pizzas",
              },
              {
                src: "/images/food-street/menu-board-sandwichs.jpg",
                label: "Tableau Sandwichs",
              },
              {
                src: "/images/food-street/menu-board-rollwichs-pizzas.jpg",
                label: "Tableau Roll'Wichs",
              },
            ].map((photo) => (
              <div
                key={photo.src}
                className="group relative aspect-square rounded-3xl overflow-hidden apple-glass p-1.5"
              >
                <div className="relative w-full h-full rounded-[20px] overflow-hidden">
                  <img
                    src={photo.src}
                    alt={photo.label}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                  />
                  <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full apple-glass-pill text-[11px] font-semibold text-[#18181B]">
                    {photo.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          6. CLUB VIP / NEWSLETTER RGPD (GRANDE CARTE MAÎTRESSE APPLE GLASS PLEINE LARGEUR)
      ===================================================================== */}
      <section id="club-vip" className="relative z-10 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <ClubVipForm />
        </div>
      </section>
    </div>
  );
}
