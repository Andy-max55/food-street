"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Star, Copy, Check, ExternalLink, ArrowRight, CheckCircle2 } from "lucide-react";

interface PromotionData {
  title: string;
  subtitle: string;
  description: string;
  promoType: string;
  prizeLabel: string;
  googleReviewUrl: string;
}

export function ReviewFunnelClient({ promotion }: { promotion: PromotionData }) {
  const [rating, setRating] = useState<number>(0);
  const [hoveredStar, setHoveredStar] = useState<number>(0);
  const [step, setStep] = useState<"RATE" | "PRIVATE_FEEDBACK" | "GOOGLE_GUIDE" | "REWARD_CLAIM" | "DONE">("RATE");

  const [privateComment, setPrivateComment] = useState("");
  const [privateEmail, setPrivateEmail] = useState("");
  const [privateSent, setPrivateSent] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false); // JAMAIS pré-cochée (RGPD)
  const [hasClickedGoogle, setHasClickedGoogle] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rewardResult, setRewardResult] = useState<{
    code: string;
    rewardLabel: string;
    expiresAt?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSelectRating = (selected: number) => {
    setRating(selected);
    setError(null);
    if (selected <= 3) {
      setStep("PRIVATE_FEEDBACK");
    } else {
      setStep("GOOGLE_GUIDE");
    }
  };

  const handleSendPrivateFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PRIVATE_FEEDBACK",
          rating,
          comment: privateComment,
          customerEmail: privateEmail || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'envoi.");
      } else {
        setPrivateSent(true);
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  const handleClaimGoogleReward = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CLAIM_GOOGLE_REWARD",
          rating: rating >= 4 ? rating : 5,
          firstName,
          customerEmail,
          marketingOptIn,
        }),
      });
      const data = await res.json();

      if (res.status === 409 && data.existingCode) {
        setRewardResult({
          code: data.existingCode,
          rewardLabel: data.rewardLabel || promotion.prizeLabel,
        });
        setStep("DONE");
        return;
      }

      if (!res.ok) {
        setError(data.error || "Impossible de valider votre participation.");
      } else {
        setRewardResult({
          code: data.code,
          rewardLabel: data.rewardLabel,
          expiresAt: data.expiresAt,
        });
        setStep("DONE");
        try {
          confetti({
            particleCount: 80,
            spread: 65,
            origin: { y: 0.6 },
          });
        } catch {
          // ignore
        }
      }
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (!rewardResult?.code) return;
    navigator.clipboard.writeText(rewardResult.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* Carte d'en-tête Soft Contemporary */}
      <div className="rounded-3xl bg-gradient-to-br from-[#18181B] to-[#27272A] text-[#FBFBF9] p-7 sm:p-9 shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-black/[0.06] text-center space-y-3">
        <span className="text-xs font-medium text-zinc-400">
          {promotion.title}
        </span>

        <h1 className="font-sans font-bold text-2xl sm:text-4xl tracking-[-0.03em] leading-snug text-white">
          Laissez votre avis et tentez de gagner :{" "}
          <span className="font-serif italic font-normal text-[#F3F2EE] underline decoration-[#C8232C] decoration-2 underline-offset-4 block mt-1">
            {promotion.prizeLabel}
          </span>
        </h1>

        <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
          {promotion.description}
        </p>
      </div>

      {/* Corps du tunnel */}
      <div className="p-7 sm:p-9 rounded-3xl bg-white border border-black/[0.06] shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-[#18181B]">
        {step !== "DONE" && (
          <div className="text-center space-y-4 pb-6 border-b border-black/[0.05]">
            <p className="text-xs font-semibold text-[#6B6B68]">
              Comment s&apos;est passé votre repas chez Food Street Évry ?
            </p>
            <div className="flex items-center justify-center gap-2 sm:gap-3">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (hoveredStar || rating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoveredStar(star)}
                    onMouseLeave={() => setHoveredStar(0)}
                    onClick={() => handleSelectRating(star)}
                    className={`p-3 rounded-2xl transition-all duration-200 ${
                      active
                        ? "bg-[#F3F2EE] scale-105"
                        : "bg-[#FBFBF9] hover:bg-[#F3F2EE]/60"
                    }`}
                    aria-label={`Noter ${star} sur 5`}
                  >
                    <Star
                      strokeWidth={1.75}
                      className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                        active ? "text-[#C8232C] fill-[#C8232C]" : "text-black/20"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            {rating === 0 && (
              <p className="text-xs text-[#6B6B68]">
                Sélectionnez une note de 1 à 5 étoiles pour continuer
              </p>
            )}
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* BRANCHE 1 À 3 ÉTOILES : RETOUR PRIVÉ */}
          {step === "PRIVATE_FEEDBACK" && (
            <motion.div
              key="private"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="pt-6 space-y-5"
            >
              {privateSent ? (
                <div className="text-center py-6 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h2 className="font-sans font-bold text-2xl tracking-[-0.02em] text-[#18181B]">
                    Merci pour votre retour
                  </h2>
                  <p className="text-sm text-[#6B6B68]">
                    Votre message a été transmis directement au gérant de Food Street Évry afin d&apos;améliorer notre service.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSendPrivateFeedback} className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#F3F2EE] text-xs sm:text-sm text-[#18181B]">
                    <p className="font-semibold mb-1">
                      Désolé que tout n&apos;ait pas été parfait ({rating}/5)
                    </p>
                    <p className="text-[#6B6B68]">
                      Dites-le directement au gérant pour qu&apos;on s&apos;améliore immédiatement en cuisine ou au comptoir.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#6B6B68] mb-1.5">
                      Que pouvons-nous améliorer ? *
                    </label>
                    <textarea
                      required
                      rows={3}
                      maxLength={1000}
                      value={privateComment}
                      onChange={(e) => setPrivateComment(e.target.value)}
                      placeholder="Temps d'attente, cuisson, oubli de sauce..."
                      className="w-full p-4 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#6B6B68] mb-1.5">
                      Votre email (si vous souhaitez être recontacté)
                    </label>
                    <input
                      type="email"
                      maxLength={120}
                      value={privateEmail}
                      onChange={(e) => setPrivateEmail(e.target.value)}
                      placeholder="votre.email@exemple.fr (optionnel)"
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 transition-all"
                    />
                  </div>

                  {error && <p className="text-xs text-[#C8232C] font-medium">{error}</p>}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 px-6 rounded-full bg-[#18181B] hover:bg-[#C8232C] text-white font-semibold text-sm transition-all duration-300"
                  >
                    {loading ? "Envoi..." : "Envoyer mon message au gérant"}
                  </button>
                </form>
              )}

              <div className="pt-4 border-t border-black/[0.05] text-center">
                <a
                  href={promotion.googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#6B6B68] hover:text-[#18181B] underline"
                >
                  Je préfère quand même publier mon avis sur Google Maps →
                </a>
              </div>
            </motion.div>
          )}

          {/* BRANCHE 4 OU 5 ÉTOILES : GUIDE VISUEL */}
          {step === "GOOGLE_GUIDE" && (
            <motion.div
              key="guide"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="pt-6 space-y-6"
            >
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#C8232C]">
                  Merci pour vos {rating} étoiles !
                </span>
                <h2 className="font-sans font-bold text-2xl tracking-[-0.02em] text-[#18181B]">
                  Comment débloquer votre cadeau en 3 étapes
                </h2>
              </div>

              <div className="space-y-3 text-xs sm:text-sm">
                <div className="p-4 rounded-2xl bg-[#F3F2EE] flex items-start gap-3.5">
                  <span className="w-6 h-6 rounded-full bg-white text-[#18181B] font-bold text-xs flex items-center justify-center flex-shrink-0">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-[#18181B]">Ouvrez la fiche Google Maps</p>
                    <p className="text-[#6B6B68] mt-0.5">
                      Cliquez sur le bouton ci-dessous (ouverture dans un nouvel onglet).
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F3F2EE] flex items-start gap-3.5">
                  <span className="w-6 h-6 rounded-full bg-white text-[#18181B] font-bold text-xs flex items-center justify-center flex-shrink-0">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-[#18181B]">Partagez votre expérience</p>
                    <p className="text-[#6B6B68] mt-0.5">
                      Un mot sur nos Pizzas, notre Cheese Naan ou notre accueil à Bras de Fer.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F3F2EE] flex items-start gap-3.5">
                  <span className="w-6 h-6 rounded-full bg-white text-[#18181B] font-bold text-xs flex items-center justify-center flex-shrink-0">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-[#18181B]">Revenez sur cette page</p>
                    <p className="text-[#6B6B68] mt-0.5">
                      Validez pour afficher et recevoir votre code promo par email.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <a
                  href={promotion.googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setHasClickedGoogle(true)}
                  className="w-full py-4 px-6 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.2)]"
                >
                  <span>1. Ouvrir Google Avis (Nouvel onglet)</span>
                  <ExternalLink className="w-4 h-4" />
                </a>

                <button
                  type="button"
                  onClick={() => setStep("REWARD_CLAIM")}
                  className={`w-full py-3.5 px-6 rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-300 ${
                    hasClickedGoogle
                      ? "bg-[#18181B] text-white"
                      : "bg-[#F3F2EE] text-[#18181B] hover:bg-[#EAE8E2]"
                  }`}
                >
                  <span>2. J&apos;ai publié mon avis → Obtenir mon code</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ÉTAPE 3 : FORMULAIRE DE RÉCEPTION DU CODE */}
          {step === "REWARD_CLAIM" && (
            <motion.div
              key="claim"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="pt-6 space-y-5"
            >
              <div>
                <span className="text-xs font-semibold text-[#C8232C]">
                  Dernière étape
                </span>
                <h2 className="font-sans font-bold text-2xl tracking-[-0.02em] text-[#18181B]">
                  Recevez votre code personnel
                </h2>
              </div>

              <form onSubmit={handleClaimGoogleReward} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#6B6B68] mb-1.5">
                    Votre Prénom *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Ex: Sarah"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F3F2EE] border border-transparent focus:border-black/15 focus:bg-white text-[#18181B] text-sm focus:outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#6B6B68] mb-1.5">
                    Votre Adresse Email *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={120}
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="votre.email@exemple.fr"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F3F2EE] border border-transparent focus:border-black/15 focus:bg-white text-[#18181B] text-sm focus:outline-none transition-all"
                  />
                </div>

                <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#F3F2EE]/70 cursor-pointer select-none text-xs text-[#6B6B68]">
                  <input
                    type="checkbox"
                    checked={marketingOptIn}
                    onChange={(e) => setMarketingOptIn(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-black/20 accent-[#C8232C]"
                  />
                  <span>
                    J&apos;accepte de recevoir les offres spéciales du Club VIP Food Street Évry et les résultats des tirages par email (RGPD — désinscription en 1 clic).
                  </span>
                </label>

                {error && (
                  <p className="text-xs font-medium text-[#C8232C] bg-[#C8232C]/10 rounded-2xl p-3.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 px-6 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.2)] disabled:opacity-50"
                >
                  {loading ? "Génération..." : "Afficher mon code promo"}
                </button>
              </form>
            </motion.div>
          )}

          {/* CARTE CODE PROMO FINALE SOFT CONTEMPORARY */}
          {step === "DONE" && rewardResult && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="text-center space-y-6 py-3"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-emerald-600">
                  Participation confirmée
                </span>
                <h2 className="font-sans font-bold text-3xl tracking-[-0.03em] text-[#18181B]">
                  Votre code Food Street
                </h2>
                <p className="text-xs text-[#6B6B68]">
                  Également envoyé par email à <strong className="text-[#18181B]">{customerEmail}</strong>
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#F3F2EE] border border-black/[0.05] space-y-4">
                <p className="text-xs font-semibold text-[#C8232C]">
                  {rewardResult.rewardLabel}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <span className="font-sans font-bold text-3xl tracking-wider text-[#18181B] bg-white px-6 py-3 rounded-2xl border border-black/[0.06] shadow-2xs">
                    {rewardResult.code}
                  </span>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="px-4 py-3 rounded-2xl bg-[#18181B] hover:bg-[#C8232C] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copier le code</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-[#6B6B68]">
                  À présenter en caisse au 14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
