"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Copy, Check, PackageOpen, Ticket, RotateCw } from "lucide-react";
import { PrizeOption } from "@/lib/crypto-code";

export interface ActiveMiniGame {
  id: string;
  slug: "wheel-of-fortune" | "scratch-card" | "mystery-box";
  name: string;
  description: string;
  cooldownDays: number;
  prizesJson: PrizeOption[];
}

interface PlayServerResult {
  prize: {
    id: string;
    label: string;
    isWinning: boolean;
    index: number;
  };
  promoCode: string | null;
  expiresAt: string | null;
}

export function MiniGamesArcade({ games }: { games: ActiveMiniGame[] }) {
  const [selectedSlug, setSelectedSlug] = useState<ActiveMiniGame["slug"]>(games[0].slug);
  const currentGame = games.find((g) => g.slug === selectedSlug) || games[0];

  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false); // JAMAIS pré-cochée (RGPD)

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [serverResult, setServerResult] = useState<PlayServerResult | null>(null);
  const [stage, setStage] = useState<"FORM" | "ANIMATING" | "REVEALED">("FORM");

  const [wheelRotation, setWheelRotation] = useState(0);
  const [selectedBoxIndex, setSelectedBoxIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
      });
    } catch {
      // ignore
    }
  };

  const handleSelectGameTab = (slug: ActiveMiniGame["slug"]) => {
    if (stage === "ANIMATING") return;
    setSelectedSlug(slug);
    setStage("FORM");
    setServerResult(null);
    setSelectedBoxIndex(null);
    setError(null);
  };

  const requestServerDraw = async (): Promise<PlayServerResult | null> => {
    setError(null);

    if (!firstName.trim() || !email.trim()) {
      setError("Veuillez renseigner votre prénom et votre adresse email pour jouer.");
      return null;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/games/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: currentGame.slug,
          firstName,
          email,
          phone,
          marketingOptIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible de lancer la partie.");
        return null;
      }
      return {
        prize: data.prize,
        promoCode: data.promoCode,
        expiresAt: data.expiresAt,
      };
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleSpinWheel = async (e: React.FormEvent) => {
    e.preventDefault();
    const drawn = await requestServerDraw();
    if (!drawn) return;

    setServerResult(drawn);
    setStage("ANIMATING");

    const prizesCount = Math.max(1, currentGame.prizesJson.length);
    const sliceAngle = 360 / prizesCount;
    const targetSliceCenter = drawn.prize.index * sliceAngle + sliceAngle / 2;
    const extraSpins = 360 * 6;
    const finalAngle = wheelRotation + extraSpins + (360 - targetSliceCenter);
    setWheelRotation(finalAngle);

    setTimeout(() => {
      setStage("REVEALED");
      if (drawn.prize.isWinning) {
        triggerConfetti();
      }
    }, 4200);
  };

  const handleStartScratchCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const drawn = await requestServerDraw();
    if (!drawn) return;

    setServerResult(drawn);
    setStage("ANIMATING");
  };

  const handleOpenMysteryBox = async (boxIdx: number) => {
    if (stage === "ANIMATING" || loading) return;
    const drawn = await requestServerDraw();
    if (!drawn) return;

    setSelectedBoxIndex(boxIdx);
    setServerResult(drawn);
    setStage("ANIMATING");

    setTimeout(() => {
      setStage("REVEALED");
      if (drawn.prize.isWinning) {
        triggerConfetti();
      }
    }, 1500);
  };

  const copyPromoCode = () => {
    if (!serverResult?.promoCode) return;
    navigator.clipboard.writeText(serverResult.promoCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 text-[#18181B]">
      {/* Barre segmentée iOS/Apple si plusieurs jeux actifs */}
      {games.length > 1 && (
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-[#F3F2EE] border border-black/[0.04]">
            {games.map((g) => {
              const active = g.slug === currentGame.slug;
              return (
                <button
                  key={g.slug}
                  type="button"
                  onClick={() => handleSelectGameTab(g.slug)}
                  className={`relative px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors ${
                    active ? "text-[#18181B] font-semibold" : "text-[#6B6B68] hover:text-[#18181B]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="games-segmented-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-[0_2px_10px_rgb(0,0,0,0.06)] border border-black/[0.04]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {g.slug === "wheel-of-fortune" && <RotateCw className="w-3.5 h-3.5" />}
                    {g.slug === "scratch-card" && <Ticket className="w-3.5 h-3.5" />}
                    {g.slug === "mystery-box" && <PackageOpen className="w-3.5 h-3.5" />}
                    <span>{g.name}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="p-7 sm:p-10 rounded-3xl bg-white border border-black/[0.06] shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-8">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C8232C]">
            Jeu Officiel Food Street Évry • Tirage Serveur
          </span>
          <h2 className="font-sans font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-[#18181B]">
            {currentGame.name}
          </h2>
          <p className="text-sm text-[#6B6B68]">{currentGame.description}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Colonne Gauche : Capture Email Obligatoire + RGPD */}
          <div className="lg:col-span-5 p-6 rounded-3xl bg-[#F3F2EE] border border-black/[0.04] space-y-4">
            <h3 className="font-sans font-bold text-base tracking-[-0.02em] text-[#18181B]">
              Vos coordonnées joueur
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#6B6B68] mb-1">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  disabled={stage !== "FORM"}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ex: Karim"
                  className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 disabled:opacity-60 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6B6B68] mb-1">
                  Email (pour recevoir le code) *
                </label>
                <input
                  type="email"
                  required
                  disabled={stage !== "FORM"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.fr"
                  className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 disabled:opacity-60 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6B6B68] mb-1">
                  Téléphone (optionnel)
                </label>
                <input
                  type="tel"
                  disabled={stage !== "FORM"}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06 12 34 56 78"
                  className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 disabled:opacity-60 transition-all"
                />
              </div>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none text-xs text-[#6B6B68]">
                <input
                  type="checkbox"
                  disabled={stage !== "FORM"}
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-black/20 accent-[#C8232C]"
                />
                <span>
                  J&apos;accepte de recevoir les offres et codes promos du Club VIP Food Street Évry par email (RGPD).
                </span>
              </label>
            </div>

            {error && (
              <p className="text-xs font-medium text-[#C8232C] bg-[#C8232C]/10 rounded-2xl p-3">
                {error}
              </p>
            )}

            <p className="text-[11px] text-[#6B6B68]">
              1 participation tous les {currentGame.cooldownDays} jour(s) par adresse email.
            </p>
          </div>

          {/* Colonne Droite : Scène du Jeu */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            {currentGame.slug === "wheel-of-fortune" && (
              <div className="flex flex-col items-center space-y-6 w-full">
                <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
                  <div className="absolute -top-3 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[22px] border-t-[#C8232C] drop-shadow-sm" />

                  <motion.div
                    animate={{ rotate: wheelRotation }}
                    transition={{ duration: 4, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full h-full rounded-full border-8 border-white shadow-[0_12px_40px_rgb(0,0,0,0.08)] relative overflow-hidden"
                    style={{
                      background:
                        "conic-gradient(#18181B 0deg 60deg, #F3F2EE 60deg 120deg, #C8232C 120deg 180deg, #EAE8E2 180deg 240deg, #27272A 240deg 300deg, #F3F2EE 300deg 360deg)",
                    }}
                  >
                    {currentGame.prizesJson.map((prize, idx) => {
                      const angle =
                        (360 / currentGame.prizesJson.length) * idx +
                        360 / currentGame.prizesJson.length / 2;
                      return (
                        <div
                          key={prize.id}
                          style={{ transform: `rotate(${angle}deg)` }}
                          className="absolute inset-0 flex justify-center pt-5"
                        >
                          <span className="text-[10px] font-semibold text-white bg-black/60 backdrop-blur-xs px-2.5 py-0.5 rounded-full h-fit max-w-[100px] truncate">
                            {prize.label.split(" ")[0]} {prize.label.split(" ")[1] || ""}
                          </span>
                        </div>
                      );
                    })}
                  </motion.div>

                  <div className="absolute w-16 h-16 rounded-full bg-white border border-black/[0.08] shadow-md flex items-center justify-center z-10 font-sans font-bold text-xs text-[#C8232C]">
                    100%
                  </div>
                </div>

                {stage === "FORM" && (
                  <button
                    type="button"
                    onClick={handleSpinWheel}
                    disabled={loading}
                    className="px-8 py-3.5 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.2)] disabled:opacity-50"
                  >
                    {loading ? "Tirage en cours..." : "Lancer la Roue Food Street"}
                  </button>
                )}
              </div>
            )}

            {currentGame.slug === "scratch-card" && (
              <div className="flex flex-col items-center space-y-5 w-full">
                {stage === "FORM" ? (
                  <div className="w-full max-w-sm p-8 rounded-3xl bg-[#F3F2EE] border border-black/[0.05] text-[#18181B] text-center space-y-4">
                    <Ticket className="w-10 h-10 mx-auto text-[#C8232C]" />
                    <h4 className="font-sans font-bold text-2xl tracking-[-0.02em]">
                      Ticket Bras de Fer
                    </h4>
                    <p className="text-xs text-[#6B6B68]">
                      Remplissez votre prénom et email à gauche puis débloquez votre ticket à gratter tactile.
                    </p>
                    <button
                      type="button"
                      onClick={handleStartScratchCard}
                      disabled={loading}
                      className="w-full py-3.5 px-6 rounded-full bg-[#18181B] hover:bg-[#C8232C] text-white font-semibold text-sm transition-all duration-300"
                    >
                      {loading ? "Préparation..." : "Obtenir mon Ticket à Gratter"}
                    </button>
                  </div>
                ) : (
                  serverResult && (
                    <ScratchCanvasCard
                      prizeLabel={serverResult.prize.label}
                      onComplete={() => {
                        setStage("REVEALED");
                        if (serverResult.prize.isWinning) {
                          triggerConfetti();
                        }
                      }}
                    />
                  )
                )}
              </div>
            )}

            {currentGame.slug === "mystery-box" && (
              <div className="w-full space-y-5 text-center">
                <p className="text-xs font-semibold text-[#6B6B68]">
                  Choisissez l&apos;une des 3 boîtes secrètes Food Street :
                </p>
                <div className="grid grid-cols-3 gap-4">
                  {[0, 1, 2].map((boxIdx) => {
                    const isPicked = selectedBoxIndex === boxIdx;
                    return (
                      <motion.button
                        key={boxIdx}
                        type="button"
                        disabled={stage !== "FORM" || loading}
                        whileHover={stage === "FORM" ? { y: -4 } : {}}
                        onClick={() => handleOpenMysteryBox(boxIdx)}
                        className={`p-6 rounded-3xl border transition-all duration-300 flex flex-col items-center justify-center gap-3 ${
                          isPicked
                            ? "bg-[#18181B] text-white border-[#18181B] shadow-lg"
                            : "bg-[#F3F2EE] hover:bg-[#EAE8E2] text-[#18181B] border-black/[0.05]"
                        }`}
                      >
                        <PackageOpen className="w-7 h-7 text-[#C8232C]" />
                        <span className="font-sans font-bold text-sm">
                          Box #{boxIdx + 1}
                        </span>
                        <span className="text-[11px] text-[#6B6B68]">
                          {isPicked ? "Ouverture..." : "Ouvrir"}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Résultat Révélé Soft */}
        <AnimatePresence>
          {stage === "REVEALED" && serverResult && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="p-7 rounded-3xl bg-[#F3F2EE] border border-black/[0.05] text-center space-y-4"
            >
              <span className="text-xs font-semibold text-[#C8232C]">
                {serverResult.prize.isWinning ? "Félicitations !" : "Résultat du tirage"}
              </span>
              <h3 className="font-sans font-bold text-2xl sm:text-3xl tracking-[-0.02em] text-[#18181B]">
                {serverResult.prize.label}
              </h3>

              {serverResult.promoCode ? (
                <div className="space-y-3 pt-2">
                  <p className="text-xs text-[#6B6B68]">
                    Présentez ce code au comptoir Food Street Évry (envoyé à <strong className="text-[#18181B]">{email}</strong>) :
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <span className="font-sans font-bold text-2xl sm:text-3xl text-[#18181B] bg-white px-6 py-3 rounded-2xl border border-black/[0.06] tracking-wider">
                      {serverResult.promoCode}
                    </span>
                    <button
                      type="button"
                      onClick={copyPromoCode}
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
                </div>
              ) : (
                <p className="text-xs text-[#6B6B68]">
                  Vous pourrez retenter votre chance dans {currentGame.cooldownDays} jour(s).
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ScratchCanvasCard({
  prizeLabel,
  onComplete,
}: {
  prizeLabel: string;
  onComplete: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#18181B";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#FBFBF9";
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Grattez ici avec votre doigt", canvas.width / 2, canvas.height / 2 - 4);
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 11px system-ui, sans-serif";
    ctx.fillText("Food Street Évry • Gare Bras de Fer", canvas.width / 2, canvas.height / 2 + 18);
  }, []);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || completed) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let transparentPixels = 0;
    for (let i = 3; i < imageData.data.length; i += 16) {
      if (imageData.data[i] === 0) {
        transparentPixels++;
      }
    }
    const totalSampled = imageData.data.length / 16;
    if (transparentPixels / totalSampled > 0.42 && !completed) {
      setCompleted(true);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      onComplete();
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="relative w-[300px] h-[170px] rounded-3xl overflow-hidden border border-black/[0.08] shadow-[0_8px_30px_rgb(0,0,0,0.06)] bg-white flex items-center justify-center select-none">
        <div className="p-4 text-center space-y-1">
          <span className="text-[11px] font-semibold text-[#C8232C]">
            Votre lot Food Street
          </span>
          <p className="font-sans font-bold text-xl text-[#18181B]">
            {prizeLabel}
          </p>
        </div>

        <canvas
          ref={canvasRef}
          width={300}
          height={170}
          onMouseDown={() => setIsDrawing(true)}
          onMouseUp={() => setIsDrawing(false)}
          onMouseLeave={() => setIsDrawing(false)}
          onMouseMove={(e) => {
            if (isDrawing) scratchAt(e.clientX, e.clientY);
          }}
          onTouchStart={() => setIsDrawing(true)}
          onTouchEnd={() => setIsDrawing(false)}
          onTouchMove={(e) => {
            const touch = e.touches[0];
            if (touch) scratchAt(touch.clientX, touch.clientY);
          }}
          className="absolute inset-0 cursor-pointer touch-none"
        />
      </div>
      <p className="text-xs text-[#6B6B68]">
        Frottez la carte pour révéler votre récompense
      </p>
    </div>
  );
}
