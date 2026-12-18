import React from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PrizeOption } from "@/lib/crypto-code";
import { MiniGamesArcade, ActiveMiniGame } from "@/components/MiniGamesArcade";
import { ClubVipForm } from "@/components/ClubVipForm";

export const dynamic = "force-dynamic";

async function getActiveMiniGames(trackQr: boolean): Promise<ActiveMiniGame[]> {
  try {
    if (trackQr) {
      await prisma.scanEvent.create({
        data: { source: "QR_JEUX" },
      });
    }

    const activeConfigs = await prisma.miniGameConfig.findMany({
      where: { isActive: true },
      orderBy: { slug: "asc" },
    });

    return activeConfigs.map((g) => ({
      id: g.id,
      slug: g.slug as ActiveMiniGame["slug"],
      name: g.name,
      description: g.description,
      cooldownDays: g.cooldownDays,
      prizesJson: Array.isArray(g.prizesJson)
        ? (g.prizesJson as unknown as PrizeOption[])
        : [],
    }));
  } catch {
    return [];
  }
}

export default async function JeuxPage({
  searchParams,
}: {
  searchParams: Promise<{ qr?: string }>;
}) {
  const sp = await searchParams;
  const activeGames = await getActiveMiniGames(sp?.qr === "1");

  return (
    <div className="min-h-screen bg-[#FBFBF9] text-[#18181B] py-12 sm:py-16 px-4">
      <div className="max-w-5xl mx-auto space-y-10">
        {activeGames.length === 0 ? (
          <div className="space-y-10">
            <div className="p-8 sm:p-12 rounded-3xl bg-white border border-black/[0.06] shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-center space-y-5 max-w-3xl mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-[#F3F2EE] text-[#C8232C] flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>

              <span className="text-xs font-semibold uppercase tracking-wider text-[#C8232C]">
                Espace Jeux-Concours Food Street Évry
              </span>

              <h1 className="font-sans font-bold text-3xl sm:text-5xl tracking-[-0.03em] text-[#18181B] leading-tight">
                Nos jeux-concours reviennent{" "}
                <span className="font-serif italic font-normal text-[#C8232C]">
                  très bientôt
                </span>{" "}
                !
              </h1>

              <p className="text-sm sm:text-base text-[#6B6B68] max-w-xl mx-auto leading-relaxed">
                Inscrivez-vous au <strong>Club VIP</strong> ci-dessous pour être prévenu dès la prochaine ouverture de la Roue Food Street, des Tickets à Gratter et de la Mystery Box.
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href="/avis"
                  className="px-7 py-3.5 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.2)]"
                >
                  Participer à l&apos;offre Avis Google du mois →
                </Link>
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#F3F2EE] hover:bg-[#EAE8E2] text-[#18181B] font-semibold text-sm transition-all"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Explorer la carte</span>
                </Link>
              </div>
            </div>

            <div className="max-w-3xl mx-auto">
              <ClubVipForm />
            </div>
          </div>
        ) : (
          <MiniGamesArcade games={activeGames} />
        )}
      </div>
    </div>
  );
}
