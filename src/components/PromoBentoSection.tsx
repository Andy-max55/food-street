"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { ArrowRight, Sparkles, Clock, Star, Gift } from "lucide-react";

interface PromoBentoSectionProps {
  promo: {
    title: string;
    subtitle: string;
    description: string;
    prizeLabel: string;
  };
}

const LIVE_SLIDES = [
  {
    id: 0,
    tag: "Certifié & Frais",
    headline: "Viandes 100% Halal certifiées • Pâte à pizza pétrie chaque matin",
    sub: "Cuisson minute au four et sur plaque à la commande.",
    href: "/menu",
    cta: "Découvrir nos recettes →",
  },
  {
    id: 1,
    tag: "Recette Signature",
    headline: "Nouveau : Roll'Wich Poulet Tandoori mariné maison",
    sub: "Servi chaud en Menu complet avec frites et boisson 33cl.",
    href: "/menu",
    cta: "Commander un Roll'Wich →",
  },
  {
    id: 2,
    tag: "Avantage Habitués",
    headline: "Club VIP : -10% et offres secrètes par email",
    sub: "Rejoignez les habitués de la Gare de Bras de Fer gratuitement.",
    href: "#club-vip",
    cta: "S'inscrire au Club VIP →",
  },
];

const STAR_MESSAGES: Record<number, string> = {
  0: "Survolez les étoiles : 30 secondes pour tenter de gagner le lot du mois !",
  1: "1 étoile • Un souci ? Dites-le directement au gérant.",
  2: "2 étoiles • Votre avis nous aide à nous améliorer chaque jour.",
  3: "3 étoiles • Merci pour votre retour constructif !",
  4: "4 étoiles • Super ! Débloquez votre code gagnant en 30 secondes ✨",
  5: "5 étoiles • Incroyable ! Cliquez pour récupérer votre lot Food Street 🔥",
};

export function PromoBentoSection({ promo }: PromoBentoSectionProps) {
  const router = useRouter();
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // États interactifs pour la carte maîtresse Avis Google & Cadeaux
  const [hoveredStar, setHoveredStar] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % LIVE_SLIDES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [isPaused]);

  const currentSlide = LIVE_SLIDES[slideIndex];

  const handleStarHover = (star: number) => {
    setHoveredStar(star);
    if (star === 5) {
      try {
        confetti({
          particleCount: 18,
          spread: 45,
          origin: { y: 0.7 },
          scalar: 0.7,
        });
      } catch {
        // ignore
      }
    }
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y });
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-5">
      {/* =====================================================================
          PIÈCE MAÎTRESSE INTERACTIVE : PUB "AVIS GOOGLE & CADEAUX" (APPLE GLASS)
      ===================================================================== */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        onMouseMove={handleCardMouseMove}
        className="relative overflow-hidden rounded-3xl apple-glass p-7 sm:p-10"
      >
        {/* Reflet lumineux interactif qui suit le curseur de la souris */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(520px circle at ${mousePos.x}% ${mousePos.y}%, rgba(200, 35, 44, 0.12), rgba(253, 230, 138, 0.14), transparent 70%)`,
          }}
          aria-hidden="true"
        />

        {/* Halo rouge/ambre en arrière-plan qui respire lentement */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gradient-to-br from-[#FCA5A5]/30 to-[#FDE68A]/35 blur-[80px] animate-aura-slow"
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Colonne Gauche : Titre + 5 Étoiles Interactives en cascade */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full apple-glass-pill text-xs font-semibold text-[#18181B]">
              <Sparkles className="w-3.5 h-3.5 text-[#C8232C]" />
              <span>{promo.title}</span>
            </div>

            <h3 className="font-sans font-bold text-2xl sm:text-4xl tracking-[-0.03em] leading-tight text-[#18181B]">
              Votre avis vaut de l&apos;or :{" "}
              <span className="font-serif italic font-normal text-[#C8232C]">
                {promo.prizeLabel}
              </span>
            </h3>

            {/* 5 étoiles interactives directement dans la pub */}
            <div className="p-4 sm:p-5 rounded-3xl bg-white/65 backdrop-blur-xl border border-white/90 shadow-2xs space-y-3 max-w-xl">
              <div
                className="flex flex-wrap items-center gap-1.5 sm:gap-3"
                onMouseLeave={() => setHoveredStar(0)}
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = hoveredStar >= star || hoveredStar === 0;
                  const isHighlighted = hoveredStar >= star;
                  return (
                    <motion.button
                      key={star}
                      type="button"
                      whileHover={{ scale: 1.18, y: -3 }}
                      whileTap={{ scale: 0.94 }}
                      transition={{ type: "spring", stiffness: 320, damping: 18 }}
                      onMouseEnter={() => handleStarHover(star)}
                      onClick={() => router.push("/avis")}
                      className={`p-2.5 rounded-2xl transition-colors ${
                        isHighlighted
                          ? "bg-[#C8232C]/10 border border-[#C8232C]/30"
                          : "bg-[#F3F2EE]/80 hover:bg-white border border-white"
                      }`}
                      aria-label={`Noter ${star} étoiles`}
                    >
                      <Star
                        className={`w-6 h-6 sm:w-7 sm:h-7 transition-colors ${
                          isHighlighted
                            ? "text-[#C8232C] fill-[#C8232C]"
                            : active
                            ? "text-amber-400 fill-amber-400"
                            : "text-black/20"
                        }`}
                      />
                    </motion.button>
                  );
                })}
              </div>

              <p className="text-xs font-semibold text-[#18181B] transition-all">
                {STAR_MESSAGES[hoveredStar]}
              </p>
            </div>

            <div className="pt-1">
              <Link
                href="/avis"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white text-sm font-semibold hover:-translate-y-0.5 transition-all duration-300 shadow-[0_10px_28px_rgb(200,35,44,0.25)]"
              >
                <span>Laisser mon avis &amp; jouer</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Colonne Droite : Carte visuelle animée du lot en lévitation douce */}
          <div className="lg:col-span-5 flex justify-center">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="w-full max-w-sm rounded-3xl apple-glass-dark text-white p-6 space-y-4 relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold text-amber-300">
                  <Gift className="w-3.5 h-3.5" />
                  <span>Lot du Mois en Jeu</span>
                </span>
                <span className="text-[11px] font-medium text-zinc-400">100% Gagnant</span>
              </div>

              <div className="flex items-center gap-4">
                <img
                  src="/images/menu/rollwich-bombay.jpg"
                  alt={promo.prizeLabel}
                  className="w-20 h-20 rounded-2xl object-cover border border-white/20 flex-shrink-0"
                />
                <div className="space-y-1">
                  <p className="font-sans font-bold text-base sm:text-lg leading-snug text-white">
                    {promo.prizeLabel}
                  </p>
                  <p className="text-xs text-zinc-400">
                    Code promo envoyé instantanément par email après votre avis.
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-zinc-300">
                <span>14 Pl. du 19 Mars 1962, Évry</span>
                <Link href="/avis" className="text-amber-300 font-semibold hover:underline">
                  Débloquer →
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* =====================================================================
          RANGÉE SECONDAIRE : PAUSE RER D EXPRESS + CARROUSEL LIVE FOOD STREET
      ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CARTE 2 — PAUSE RER D EXPRESS */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="lg:col-span-6 group relative overflow-hidden rounded-3xl apple-glass p-7 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full apple-glass-pill text-xs font-semibold text-[#18181B]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <Clock className="w-3.5 h-3.5 text-[#6B6B68]" />
              <span>Prêt en 10–15 min</span>
            </div>

            <h3 className="font-sans font-bold text-xl sm:text-2xl tracking-[-0.03em] text-[#18181B]">
              Pause RER D{" "}
              <span className="font-serif italic font-normal text-[#C8232C]">
                Express
              </span>
            </h3>

            <p className="text-xs sm:text-sm text-[#6B6B68] leading-relaxed">
              Commandez depuis le train et récupérez votre Pizza ou Cheese Naan tout chaud face à la sortie Gare de Bras de Fer.
            </p>
          </div>

          <div className="pt-5 flex items-end justify-between gap-3">
            <Link
              href="/menu"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#18181B] group-hover:text-[#C8232C] transition-colors"
            >
              <span>Commander en Click &amp; Collect</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-white/80 shadow-sm flex-shrink-0 group-hover:rotate-3 group-hover:scale-105 transition-all duration-500 ease-out">
              <img
                src="/images/menu/sandwich-escalope-chef.jpg"
                alt="Cheese Naan Food Street"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </motion.div>

        {/* CARTE 3 — CARROUSEL LIVE FOOD STREET */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="lg:col-span-6 relative overflow-hidden rounded-3xl apple-glass p-7 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C8232C]">
              Live Food Street
            </span>

            <div className="flex items-center gap-1.5">
              {LIVE_SLIDES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIndex(s.id)}
                  aria-label={`Afficher l'annonce ${s.id + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    slideIndex === s.id
                      ? "w-5 bg-[#C8232C]"
                      : "w-1.5 bg-black/15 hover:bg-black/30"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="my-4 min-h-[96px] flex items-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className="space-y-1.5"
              >
                <span className="inline-block text-xs font-medium text-[#6B6B68]">
                  {currentSlide.tag}
                </span>
                <h4 className="font-sans font-bold text-lg sm:text-xl leading-snug tracking-[-0.02em] text-[#18181B]">
                  {currentSlide.headline}
                </h4>
                <p className="text-xs text-[#6B6B68] leading-relaxed">
                  {currentSlide.sub}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div>
            <Link
              href={currentSlide.href}
              className="inline-flex items-center text-xs font-semibold text-[#C8232C] hover:text-[#A81B23] transition-colors"
            >
              {currentSlide.cta}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
