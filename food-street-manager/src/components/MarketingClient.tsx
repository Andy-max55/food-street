"use client";

import React, { useEffect, useState } from "react";
import {
  Star,
  Gamepad2,
  Users,
  QrCode,
  Power,
  Save,
  Download,
  Send,
  CheckCircle2,
} from "lucide-react";

export interface MarketingDataDTO {
  promotion: {
    title: string;
    subtitle: string;
    description: string;
    promoType: "MONTHLY_RAFFLE" | "INSTANT_PRIZE" | "DISCOUNT";
    prizeLabel: string;
    googleReviewUrl: string;
    isActive: boolean;
  };
  miniGames: {
    id: string;
    slug: "wheel-of-fortune" | "scratch-card" | "mystery-box";
    name: string;
    description: string;
    isActive: boolean;
    cooldownDays: number;
    prizesJson: { id: string; label: string; probability: number; isWinning: boolean }[];
  }[];
  leads: {
    id: string;
    firstName: string;
    email: string;
    phone: string | null;
    marketingOptIn: boolean;
    source: string;
    createdAt: string;
  }[];
  privateFeedbacks: {
    id: string;
    rating: number;
    comment: string | null;
    customerEmail: string | null;
    createdAt: string;
  }[];
}

export function MarketingClient({ data }: { data: MarketingDataDTO }) {
  const [subTab, setSubTab] = useState<"PROMO_AVIS" | "MINI_GAMES" | "CRM_QRCODES">("PROMO_AVIS");
  const [toast, setToast] = useState<string | null>(null);

  const [promoForm, setPromoForm] = useState(data.promotion);
  const [gamesState, setGamesState] = useState(data.miniGames);

  // Campagne
  const [subject, setSubject] = useState("🔥 Offre VIP Food Street Évry : -20% ce week-end !");
  const [headline, setHeadline] = useState("Votre Pizza ou Cheese Naan vous attend à Bras de Fer");
  const [bodyText, setBodyText] = useState(
    "Présentez cet email au comptoir Food Street (14 Pl. du 19 Mars 1962, Évry) pour profiter d'une boisson 33cl offerte + -20% sur votre menu."
  );
  const [promoCode, setPromoCode] = useState("FS-VIP20");
  const [sending, setSending] = useState(false);

  // QR Codes
  const [qrPreviews, setQrPreviews] = useState<Record<string, { url: string; dataUrl: string }>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    if (subTab === "CRM_QRCODES" && Object.keys(qrPreviews).length === 0) {
      Promise.all(
        ["/avis", "/menu", "/jeux"].map(async (target) => {
          const res = await fetch(`/api/manager/qrcode?target=${encodeURIComponent(target)}`);
          const d = await res.json();
          return [target, { url: d.url, dataUrl: d.dataUrl }] as const;
        })
      )
        .then((entries) => setQrPreviews(Object.fromEntries(entries)))
        .catch(() => {});
    }
  }, [subTab, qrPreviews]);

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/manager/marketing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "PROMOTION", payload: promoForm }),
    });
    if (res.ok) {
      showToast("Offre du mois & URL Google Avis mises à jour sur le site public !");
    }
  };

  const handleSaveGame = async (game: MarketingDataDTO["miniGames"][0]) => {
    const res = await fetch("/api/manager/marketing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "MINIGAME",
        payload: {
          slug: game.slug,
          isActive: game.isActive,
          cooldownDays: game.cooldownDays,
          prizesJson: game.prizesJson,
        },
      }),
    });
    if (res.ok) {
      showToast(`${game.name} : ${game.isActive ? "ACTIVÉ" : "DÉSACTIVÉ"} sur le site public !`);
    }
  };

  const handleExportCsv = () => {
    const headers = ["Prénom", "Email", "Téléphone", "OptIn_RGPD", "Source", "Date"];
    const rows = data.leads.map((l) => [
      `"${l.firstName}"`,
      `"${l.email}"`,
      `"${l.phone || ""}"`,
      l.marketingOptIn ? "OUI" : "NON",
      l.source,
      new Date(l.createdAt).toLocaleDateString("fr-FR"),
    ]);
    const csv =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `foodstreet-clients-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const res = await fetch("/api/manager/marketing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, headline, bodyText, promoCode }),
    });
    const d = await res.json();
    setSending(false);
    if (res.ok) {
      showToast(
        `Campagne envoyée à ${d.sentCount} client(s) opt-in RGPD ${
          d.simulated ? "(Simulation console)" : "via Resend"
        } !`
      );
    } else {
      showToast(d.error || "Erreur.");
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header + 3 sous-onglets */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl text-slate-900">
            Marketing, Avis Google &amp; Mini-Jeux
          </h1>
          <p className="text-xs text-slate-500">
            Pilotez à distance les campagnes et animations affichées sur le site public (Port 3000)
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200/90">
          <button
            onClick={() => setSubTab("PROMO_AVIS")}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              subTab === "PROMO_AVIS"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>1. Offre &amp; Avis Google</span>
          </button>

          <button
            onClick={() => setSubTab("MINI_GAMES")}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              subTab === "MINI_GAMES"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>2. Mini-Jeux (ON/OFF)</span>
          </button>

          <button
            onClick={() => setSubTab("CRM_QRCODES")}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              subTab === "CRM_QRCODES"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>3. Base Clients &amp; QR Codes</span>
          </button>
        </div>
      </div>

      {/* SOUS-ONGLET 1 : OFFRE DU MOIS & AVIS GOOGLE */}
      {subTab === "PROMO_AVIS" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSavePromo}
            className="lg:col-span-7 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4 shadow-2xs"
          >
            <h2 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Configuration de l&apos;Offre du Mois &amp; Lien Avis Google
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Titre de l&apos;opération
                </label>
                <input
                  type="text"
                  required
                  value={promoForm.title}
                  onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Type d&apos;offre
                </label>
                <select
                  value={promoForm.promoType}
                  onChange={(e) =>
                    setPromoForm({
                      ...promoForm,
                      promoType: e.target.value as MarketingDataDTO["promotion"]["promoType"],
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold"
                >
                  <option value="MONTHLY_RAFFLE">Tirage au sort de fin de mois</option>
                  <option value="INSTANT_PRIZE">Lot immédiat</option>
                  <option value="DISCOUNT">Réduction %</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Lot à gagner mis en avant (prizeLabel)
              </label>
              <input
                type="text"
                required
                value={promoForm.prizeLabel}
                onChange={(e) => setPromoForm({ ...promoForm, prizeLabel: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-[#C8232C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                required
                value={promoForm.description}
                onChange={(e) =>
                  setPromoForm({ ...promoForm, description: e.target.value })
                }
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                URL Google Avis officielle
              </label>
              <input
                type="url"
                required
                value={promoForm.googleReviewUrl}
                onChange={(e) =>
                  setPromoForm({ ...promoForm, googleReviewUrl: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Enregistrer la promotion</span>
            </button>
          </form>

          {/* Retours privés 1 à 3 étoiles */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-3 shadow-2xs">
            <h2 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Retours Clients Privés 1–3★ ({data.privateFeedbacks.length})
            </h2>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {data.privateFeedbacks.map((fb) => (
                <div
                  key={fb.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-600">{fb.rating} / 5 ★</span>
                    <span className="text-slate-400">
                      {new Date(fb.createdAt).toLocaleDateString("fr-FR")}
                    </span>
                  </div>
                  <p className="text-slate-800">{fb.comment}</p>
                  {fb.customerEmail && (
                    <p className="text-[#C8232C] font-semibold">{fb.customerEmail}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SOUS-ONGLET 2 : ACTIVATION DES 3 MINI-JEUX */}
      {subTab === "MINI_GAMES" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {gamesState.map((game, gIdx) => (
            <div
              key={game.slug}
              className="p-6 rounded-2xl bg-white border border-slate-200/80 flex flex-col justify-between space-y-5 shadow-2xs"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono text-slate-400">{game.slug}</p>
                    <h3 className="font-bold text-lg text-slate-900">{game.name}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...game, isActive: !game.isActive };
                      setGamesState((prev) =>
                        prev.map((item, idx) => (idx === gIdx ? next : item))
                      );
                      handleSaveGame(next);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                      game.isActive
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{game.isActive ? "ON (Actif)" : "OFF"}</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Délai entre 2 parties (jours)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={game.cooldownDays}
                    onChange={(e) => {
                      const val = Number(e.target.value || 0);
                      setGamesState((prev) =>
                        prev.map((item, idx) =>
                          idx === gIdx ? { ...item, cooldownDays: val } : item
                        )
                      );
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">
                    Lots &amp; Probabilités (%)
                  </p>
                  {game.prizesJson.map((prize, pIdx) => (
                    <div
                      key={prize.id}
                      className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200/70"
                    >
                      <input
                        type="text"
                        value={prize.label}
                        onChange={(e) => {
                          const nextPrizes = [...game.prizesJson];
                          nextPrizes[pIdx] = { ...prize, label: e.target.value };
                          setGamesState((prev) =>
                            prev.map((item, idx) =>
                              idx === gIdx ? { ...item, prizesJson: nextPrizes } : item
                            )
                          );
                        }}
                        className="flex-1 bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={prize.probability}
                        onChange={(e) => {
                          const nextPrizes = [...game.prizesJson];
                          nextPrizes[pIdx] = {
                            ...prize,
                            probability: Number(e.target.value || 0),
                          };
                          setGamesState((prev) =>
                            prev.map((item, idx) =>
                              idx === gIdx ? { ...item, prizesJson: nextPrizes } : item
                            )
                          );
                        }}
                        className="w-14 px-2 py-1 rounded-lg bg-white border border-slate-200 text-right text-xs font-bold"
                      />
                      <span className="text-xs text-slate-400">%</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSaveGame(game)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-[#C8232C] text-white text-xs font-bold transition-colors"
              >
                Enregistrer les lots
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SOUS-ONGLET 3 : BASE CLIENTS, CAMPAGNES & QR CODES */}
      {subTab === "CRM_QRCODES" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-slate-900">
                  Base Clients ({data.leads.length})
                </h2>
                <button
                  onClick={handleExportCsv}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#C8232C]" />
                  <span>Exporter CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto max-h-72">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3">Prénom</th>
                      <th className="py-2 pr-3">Email</th>
                      <th className="py-2 pr-3">Source</th>
                      <th className="py-2">Opt-in RGPD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.leads.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2.5 pr-3 font-bold text-slate-900">{l.firstName}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{l.email}</td>
                        <td className="py-2.5 pr-3 text-slate-500">{l.source}</td>
                        <td className="py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              l.marketingOptIn
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {l.marketingOptIn ? "OUI" : "NON"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <form
              onSubmit={handleSendCampaign}
              className="lg:col-span-5 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-3"
            >
              <h2 className="font-bold text-base text-slate-900">
                Envoyer une Campagne Email RGPD
              </h2>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Sujet"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
              />
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Titre"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
              <textarea
                rows={3}
                required
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="Code promo (optionnel)"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold"
              />
              <button
                type="submit"
                disabled={sending}
                className="w-full py-2.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold inline-flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? "Envoi..." : "Diffuser aux clients Opt-In"}</span>
              </button>
            </form>
          </div>

          {/* Générateur de QR Codes imprimables */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { target: "/avis", title: "QR Code Avis & Tirage" },
              { target: "/menu", title: "QR Code Carte & Click & Collect" },
              { target: "/jeux", title: "QR Code Mini-Jeux" },
            ].map((card) => {
              const preview = qrPreviews[card.target];
              return (
                <div
                  key={card.target}
                  className="p-5 rounded-2xl bg-white border border-slate-200/80 text-center space-y-3"
                >
                  <h3 className="font-bold text-sm text-slate-900">{card.title}</h3>
                  <div className="w-40 h-40 mx-auto bg-slate-50 p-2 rounded-xl border border-slate-200 flex items-center justify-center">
                    {preview?.dataUrl ? (
                      <img src={preview.dataUrl} alt={card.title} className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-xs text-slate-400">Génération...</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {preview?.dataUrl && (
                      <a
                        href={preview.dataUrl}
                        download={`foodstreet-qr-${card.target.slice(1)}.png`}
                        className="flex-1 py-2 rounded-xl bg-[#C8232C] text-white text-xs font-bold"
                      >
                        PNG
                      </a>
                    )}
                    <a
                      href={`/api/manager/qrcode?target=${encodeURIComponent(card.target)}&format=svg`}
                      download={`foodstreet-qr-${card.target.slice(1)}.svg`}
                      className="flex-1 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      SVG
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
