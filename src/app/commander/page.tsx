"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  Trash2,
  Plus,
  Minus,
  MapPin,
  ArrowLeft,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { formatPriceEuros } from "@/lib/fallback-data";

const PICKUP_SLOTS = [
  "Dès que possible (env. 15 min)",
  "Dans 30 minutes",
  "Dans 45 minutes",
  "12h15 (Pause Midi)",
  "12h45 (Pause Midi)",
  "13h15 (Pause Midi)",
  "19h30 (Soirée)",
  "20h00 (Soirée)",
  "20h30 (Soirée)",
  "21h00 (Soirée)",
];

export default function CommanderPage() {
  const { items, updateQuantity, removeItem, clearCart, totalCents } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [pickupTime, setPickupTime] = useState(PICKUP_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false); // JAMAIS pré-cochée (RGPD)

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    totalCents: number;
    pickupTime: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Votre panier est vide. Ajoutez des produits depuis la carte.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          pickupTime,
          notes,
          marketingOptIn,
          items: items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
            selectedOptions: (i.selectedOptions || []).map((o) => ({
              optionItemId: o.optionItemId,
              groupName: o.groupName,
              itemName: o.itemName,
              priceCents: o.priceCents,
            })),
            itemNote: i.itemNote || "",
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible de valider la commande.");
      } else {
        setConfirmedOrder({
          orderNumber: data.orderNumber,
          totalCents: data.totalCents,
          pickupTime: data.pickupTime,
        });
        clearCart();
      }
    } catch {
      setError("Erreur réseau. Veuillez vérifier votre connexion.");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="min-h-[80vh] bg-[#FBFBF9] text-[#18181B] py-14 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full p-8 sm:p-10 rounded-3xl bg-white border border-black/[0.06] shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Commande transmise en cuisine
            </span>
            <h1 className="font-sans font-bold text-3xl tracking-[-0.03em] text-[#18181B]">
              Merci {customerName} !
            </h1>
            <p className="text-sm text-[#6B6B68]">
              Présentez ce numéro au comptoir Click &amp; Collect Food Street :
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#F3F2EE] border border-black/[0.05] space-y-2">
            <p className="text-xs font-medium text-[#6B6B68]">
              Numéro de commande
            </p>
            <p className="font-sans font-bold text-4xl tracking-[-0.03em] text-[#C8232C]">
              {confirmedOrder.orderNumber}
            </p>
            <p className="text-xs text-[#6B6B68] pt-1">
              Créneau : <strong className="text-[#18181B]">{confirmedOrder.pickupTime}</strong> • Total :{" "}
              <strong className="text-[#18181B]">{formatPriceEuros(confirmedOrder.totalCents)}</strong>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FBFBF9] border border-black/[0.05] text-xs text-[#6B6B68] space-y-1 text-left">
            <p className="font-semibold text-[#18181B] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#C8232C]" />
              <span>Retrait : 14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes</span>
            </p>
            <p>Face Gare RER D Bras de Fer • Règlement rapide au comptoir lors du retrait.</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/avis"
              className="flex-1 py-3.5 px-5 rounded-full bg-[#C8232C] text-white font-semibold text-sm hover:bg-[#A81B23] transition-all"
            >
              Participer au tirage sur /avis
            </Link>
            <Link
              href="/"
              className="flex-1 py-3.5 px-5 rounded-full bg-[#F3F2EE] text-[#18181B] font-semibold text-sm hover:bg-[#EAE8E2] transition-all"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFBF9] text-[#18181B] py-10 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div>
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#6B6B68] hover:text-[#18181B] mb-3 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retourner à la carte</span>
          </Link>
          <h1 className="font-sans font-bold text-3xl sm:text-5xl tracking-[-0.03em] text-[#18181B]">
            Click &amp;{" "}
            <span className="font-serif italic font-normal text-[#C8232C]">
              Collect
            </span>
          </h1>
          <p className="text-sm text-[#6B6B68] mt-1">
            Retrait rapide au 14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes (Face Gare de Bras de Fer RER D).
          </p>
        </div>

        {items.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white border border-black/[0.06] shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F3F2EE] flex items-center justify-center mx-auto text-[#6B6B68]">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h2 className="font-sans font-bold text-2xl tracking-[-0.02em] text-[#18181B]">
              Votre panier est vide
            </h2>
            <p className="text-sm text-[#6B6B68] max-w-md mx-auto">
              Sélectionnez vos Pizzas, Sandwichs Cheese Naan ou Roll&apos;Wichs sur notre carte avant de valider.
            </p>
            <Link
              href="/menu"
              className="inline-block px-7 py-3.5 rounded-full bg-[#C8232C] text-white font-semibold text-sm hover:bg-[#A81B23] transition-all"
            >
              Explorer la carte
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Formulaire Client Haut Contraste */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 p-7 sm:p-9 rounded-3xl bg-white border border-zinc-200/90 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-6"
            >
              <h2 className="font-sans font-bold text-xl tracking-[-0.02em] text-[#18181B] border-b border-zinc-100 pb-3">
                Vos coordonnées &amp; créneau de retrait
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                    Créneau de retrait souhaité *
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2" />
                    <select
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white border border-zinc-300 text-[#18181B] text-sm font-medium focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 transition-all"
                    >
                      {PICKUP_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                      Prénom &amp; Nom *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Ex: Karim Benali"
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                      Téléphone mobile *
                    </label>
                    <input
                      type="tel"
                      required
                      minLength={8}
                      maxLength={25}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="06 12 34 56 78"
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                    Adresse Email *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={120}
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="votre.email@exemple.fr"
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                    Précisions générales pour la commande (optionnel)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Couverts, serviettes supplémentaires, code promo..."
                    className="w-full p-4 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 transition-all"
                  />
                </div>

                <label className="flex items-start gap-3 p-4 rounded-2xl bg-zinc-50 border border-zinc-200 cursor-pointer select-none text-xs text-zinc-700">
                  <input
                    type="checkbox"
                    checked={marketingOptIn}
                    onChange={(e) => setMarketingOptIn(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-zinc-400 accent-[#C8232C]"
                  />
                  <span>
                    Je souhaite recevoir les offres exclusives du Club VIP Food Street Évry par email (Opt-in RGPD facultatif).
                  </span>
                </label>
              </div>

              {error && (
                <p className="text-xs font-medium text-[#C8232C] bg-[#C8232C]/10 rounded-2xl p-3.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 px-6 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.2)] disabled:opacity-50"
              >
                {submitting
                  ? "Transmission en cuisine..."
                  : `Confirmer ma commande • ${formatPriceEuros(totalCents)}`}
              </button>
            </form>

            {/* Récapitulatif Panier */}
            <div className="lg:col-span-5 p-7 sm:p-8 rounded-3xl bg-[#F3F2EE] border border-black/[0.05] space-y-5">
              <h2 className="font-sans font-bold text-xl tracking-[-0.02em] text-[#18181B] border-b border-black/[0.06] pb-3">
                Votre Panier ({items.reduce((s, i) => s + i.quantity, 0)})
              </h2>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.lineKey}
                    className="p-3.5 rounded-2xl bg-white border border-zinc-200/80 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover flex-shrink-0 bg-[#F3F2EE]"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#18181B] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs font-semibold text-[#C8232C]">
                            {formatPriceEuros(item.priceCents)} / u
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.lineKey, item.quantity - 1)}
                          className="w-6 h-6 rounded-full bg-zinc-100 hover:bg-zinc-200 text-[#18181B] flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.lineKey, item.quantity + 1)}
                          className="w-6 h-6 rounded-full bg-zinc-100 hover:bg-zinc-200 text-[#18181B] flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.lineKey)}
                          className="p-1 text-[#6B6B68] hover:text-[#C8232C]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {item.selectedOptions && item.selectedOptions.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-zinc-100">
                        {item.selectedOptions.map((opt, idx) => (
                          <span
                            key={`${opt.optionItemId}-${idx}`}
                            className="px-2 py-0.5 rounded bg-zinc-100 text-[10px] font-medium text-zinc-700"
                          >
                            {opt.itemName}
                          </span>
                        ))}
                      </div>
                    )}

                    {item.itemNote && (
                      <p className="text-[11px] italic text-amber-700">
                        Note : {item.itemNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t border-black/[0.06] pt-4 space-y-2">
                <div className="flex justify-between text-xs text-[#6B6B68]">
                  <span>Préparation Click &amp; Collect</span>
                  <span className="text-emerald-700 font-semibold">Offerte</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="font-semibold text-sm text-[#18181B]">
                    Total à régler au retrait
                  </span>
                  <span className="font-bold text-2xl tracking-[-0.02em] text-[#18181B]">
                    {formatPriceEuros(totalCents)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
