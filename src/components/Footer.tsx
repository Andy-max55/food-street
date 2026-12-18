"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Phone, Clock, Copy, Check, ExternalLink, Train } from "lucide-react";
import { FoodStreetLogo } from "@/components/FoodStreetLogo";

const EXACT_ADDRESS = "14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes";
const GOOGLE_MAPS_URL = "https://www.google.com/maps/place/Food+street/@48.6225977,2.4509201,17z";

export function Footer() {
  const pathname = usePathname();
  const [copiedAddress, setCopiedAddress] = useState(false);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(EXACT_ADDRESS);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2500);
  };

  return (
    <footer className="relative overflow-hidden bg-[#F3F2EE]/80 text-[#6B6B68] border-t border-black/[0.05]">
      {/* Aura ambiante douce derrière la carte Contact Apple Glass */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-64 rounded-full bg-gradient-to-r from-[#FDE68A]/25 via-[#FCA5A5]/20 to-[#E7E5E4]/30 blur-[110px]"
        aria-hidden="true"
      />

      {/* =====================================================================
          SECTION #CONTACT : CARTE APPLE LIQUID GLASS (CIBLE DU BOUTON CONTACT)
      ===================================================================== */}
      <div id="contact" className="scroll-mt-28 max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-10 relative z-10">
        <div className="rounded-3xl apple-glass p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full apple-glass-pill text-xs font-semibold text-[#C8232C]">
              <Train className="w-3.5 h-3.5" />
              <span>Face Gare RER D • Le Bras de Fer</span>
            </span>

            <h2 className="font-sans font-bold text-2xl sm:text-4xl tracking-[-0.03em] text-[#18181B]">
              Nous trouver &amp;{" "}
              <span className="font-serif italic font-normal text-[#C8232C]">
                nous contacter
              </span>
            </h2>

            <p className="text-xs sm:text-sm text-[#6B6B68] leading-relaxed">
              À 30 secondes à pied de la sortie du RER D (Gare de Bras de Fer – Évry-Génopole). Salle intérieure rénovée climatisée, vente à emporter et Click &amp; Collect.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Bloc Adresse + Copier */}
            <div className="p-5 rounded-2xl bg-white/70 backdrop-blur-xl border border-white/90 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="w-8 h-8 rounded-xl bg-[#F3F2EE] text-[#C8232C] flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6B68]">
                  Adresse exacte
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#18181B] leading-snug">
                  14 Pl. du 19 Mars 1962, 91000 Évry-Courcouronnes
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyAddress}
                className="w-full py-2 px-3 rounded-xl bg-[#F3F2EE] hover:bg-[#EAE8E2] text-[#18181B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedAddress ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Adresse copiée !</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copier l&apos;adresse</span>
                  </>
                )}
              </button>
            </div>

            {/* Bloc Téléphone cliquable */}
            <div className="p-5 rounded-2xl bg-white/70 backdrop-blur-xl border border-white/90 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="w-8 h-8 rounded-xl bg-[#F3F2EE] text-[#C8232C] flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6B68]">
                  Ligne directe
                </p>
                <a
                  href="tel:0973102244"
                  className="block text-base font-bold text-[#18181B] hover:text-[#C8232C] transition-colors"
                >
                  09 73 10 22 44
                </a>
                <p className="text-[11px] text-[#6B6B68]">
                  Commandes &amp; renseignements
                </p>
              </div>

              <a
                href="tel:0973102244"
                className="w-full py-2 px-3 rounded-xl bg-[#18181B] hover:bg-[#C8232C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Appeler</span>
              </a>
            </div>

            {/* Bloc Horaires & Itinéraire Google Maps */}
            <div className="p-5 rounded-2xl bg-white/70 backdrop-blur-xl border border-white/90 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="w-8 h-8 rounded-xl bg-[#F3F2EE] text-emerald-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B6B68]">
                  Horaires 7j/7
                </p>
                <p className="text-sm font-bold text-[#18181B]">
                  11h00 – 22h00
                </p>
                <p className="text-[11px] text-[#6B6B68]">
                  Service continu du lundi au dimanche
                </p>
              </div>

              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 px-3 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
              >
                <span>Itinéraire Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Liens bas de page */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 border-t border-black/[0.05] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-4">
          <FoodStreetLogo darkText={true} compact={true} />
          <span>© {new Date().getFullYear()} Food Street Évry — 100% Halal • Fait minute</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Link href="/menu" className="hover:text-[#18181B] transition-colors">
            La Carte
          </Link>
          <Link href="/commander" className="hover:text-[#18181B] transition-colors">
            Click &amp; Collect
          </Link>
          <Link href="/avis" className="text-[#C8232C] font-semibold hover:underline">
            Avis &amp; Cadeaux
          </Link>
          <Link href="/jeux" className="hover:text-[#18181B] transition-colors">
            Mini-Jeux
          </Link>
        </div>
      </div>
    </footer>
  );
}
