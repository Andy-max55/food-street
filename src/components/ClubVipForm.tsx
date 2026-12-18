"use client";

import React, { useState } from "react";
import { CheckCircle2, ArrowRight, Sparkles, Gift, BellRing, Crown } from "lucide-react";

export function ClubVipForm() {
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false); // JAMAIS pré-cochée (RGPD)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!marketingOptIn) {
      setError("Veuillez cocher la case d'accord RGPD pour recevoir les offres du Club VIP.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          email,
          phone,
          marketingOptIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Une erreur est survenue.");
      } else {
        setSuccess(true);
      }
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="p-10 sm:p-14 rounded-[36px] apple-glass border border-white shadow-[0_24px_70px_rgba(0,0,0,0.08)] text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="font-sans font-bold text-3xl tracking-[-0.03em] text-[#18181B]">
          Bienvenue dans le Club VIP Food Street
        </h3>
        <p className="text-base text-[#6B6B68] max-w-lg mx-auto">
          Merci <strong>{firstName}</strong> ! Vos codes promos exclusifs, invitations aux mini-jeux et offres privilèges seront envoyés sur <strong>{email}</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="relative rounded-[36px] apple-glass border border-white/95 shadow-[0_24px_75px_rgba(24,24,27,0.08)] p-7 sm:p-12 lg:p-14 overflow-hidden">
      {/* Halo décoratif interne */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#C8232C]/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-amber-300/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Colonne Gauche : Proposition de valeur & Bénéfices visuels (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#C8232C]/10 border border-[#C8232C]/20 text-xs font-bold uppercase tracking-wider text-[#C8232C]">
            <Crown className="w-4 h-4" />
            <span>Club VIP Food Street • Bras de Fer Évry</span>
          </div>

          <h2 className="font-sans font-bold text-3xl sm:text-5xl tracking-[-0.03em] leading-[1.08] text-[#18181B]">
            Rejoignez le cercle des{" "}
            <span className="font-serif italic font-normal text-[#C8232C]">
              habitués privilégiés
            </span>{" "}
            d&apos;Évry.
          </h2>

          <p className="text-base text-[#52525B] leading-relaxed">
            Inscrivez-vous gratuitement en 15 secondes pour débloquer nos avantages réservés aux membres du quartier Bras de Fer :
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
            <div className="p-4 rounded-2xl bg-white/90 border border-zinc-200/90 shadow-2xs space-y-1.5">
              <div className="w-9 h-9 rounded-xl bg-[#C8232C]/10 text-[#C8232C] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <p className="font-bold text-sm text-[#18181B]">Offres Exclusives</p>
              <p className="text-xs text-[#6B6B68] leading-snug">
                Promos flash Pizzas Senior &amp; Menus Cheese Naan chaque semaine.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/90 border border-zinc-200/90 shadow-2xs space-y-1.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <BellRing className="w-4 h-4" />
              </div>
              <p className="font-bold text-sm text-[#18181B]">Avant-Premières</p>
              <p className="text-xs text-[#6B6B68] leading-snug">
                Alerte immédiate dès l&apos;ouverture de la Roue &amp; des Mini-Jeux.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/90 border border-zinc-200/90 shadow-2xs space-y-1.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <Gift className="w-4 h-4" />
              </div>
              <p className="font-bold text-sm text-[#18181B]">Surprise Fidélité</p>
              <p className="text-xs text-[#6B6B68] leading-snug">
                Cadeaux surprises, desserts offerts et tirages mensuels VIP.
              </p>
            </div>
          </div>
        </div>

        {/* Colonne Droite : Formulaire Haut Contraste (6 cols) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 p-6 sm:p-8 rounded-3xl bg-white/95 border border-zinc-200/90 shadow-[0_12px_40px_rgba(0,0,0,0.06)] text-[#18181B] space-y-5"
        >
          <div className="border-b border-zinc-100 pb-3">
            <h3 className="font-sans font-bold text-xl tracking-[-0.02em] text-[#18181B]">
              Inscription gratuite en 1 clic
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Zéro spam • Désinscription instantanée à tout moment
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                Votre Prénom *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex: Karim"
                className="w-full px-4 py-3.5 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm font-medium transition-all focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                  Adresse email *
                </label>
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="karim@email.fr"
                  className="w-full px-4 py-3.5 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm font-medium transition-all focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                  Téléphone Mobile (optionnel)
                </label>
                <input
                  type="tel"
                  maxLength={25}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06 12 34 56 78"
                  className="w-full px-4 py-3.5 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm font-medium transition-all focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15"
                />
              </div>
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 cursor-pointer select-none text-xs text-zinc-700">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-zinc-400 accent-[#C8232C]"
            />
            <span>
              J&apos;accepte de recevoir les offres exclusives et codes promos de <strong>Food Street Évry</strong> par email (Conformité RGPD — désinscription en 1 clic à tout moment).
            </span>
          </label>

          {error && (
            <p className="text-xs font-semibold text-[#C8232C] bg-[#C8232C]/10 border border-[#C8232C]/20 rounded-2xl px-4 py-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full px-8 py-4 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-300 shadow-[0_10px_28px_rgb(200,35,44,0.25)] disabled:opacity-50"
          >
            <span>{loading ? "Inscription en cours..." : "Activer mon Accès Club VIP"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
