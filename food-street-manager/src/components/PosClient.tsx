"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  TicketCheck,
  Search,
  Utensils,
  ShoppingBag,
  CreditCard,
  Banknote,
  Ticket,
  X,
  Check,
  AlertTriangle,
} from "lucide-react";
import { formatEuros } from "@/lib/prisma";

export interface PosOptionItem {
  id: string;
  name: string;
  priceCents: number;
  isAvailable: boolean;
}

export interface PosOptionGroup {
  id: string;
  name: string;
  type: "SINGLE" | "MULTIPLE";
  isRequired: boolean;
  maxSelections: number | null;
  items: PosOptionItem[];
}

export interface PosMenuItem {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  category: string;
  imageUrl: string;
  stockQuantity: number | null;
  lowStockAlert: number;
  isAvailable: boolean;
  optionGroups?: PosOptionGroup[];
}

export interface PosSelectedOption {
  optionItemId: string;
  groupName: string;
  itemName: string;
  priceCents: number;
}

interface TicketLine {
  lineKey: string;
  menuItemId: string;
  name: string;
  priceCents: number; // prix unitaire (base + options)
  quantity: number;
  maxStock: number | null;
  selectedOptions: PosSelectedOption[];
  itemNote: string;
}

interface ConfirmedTicket {
  id: string;
  orderNumber: string;
  customerName: string;
  source: string;
  paymentMethod: string;
  notes: string | null;
  totalCents: number;
  createdAt: string;
  items: {
    name: string;
    quantity: number;
    priceCents: number;
    selectedOptionsJson?: PosSelectedOption[] | null;
    itemNote?: string | null;
  }[];
}

const CATEGORIES = [
  "Tous",
  "Pizzas",
  "Sandwichs & Naans",
  "Roll'Wichs & Tacos",
  "Snacks & Salades",
  "Desserts & Boissons",
];

function buildPosLineKey(
  menuItemId: string,
  options: PosSelectedOption[],
  note: string
): string {
  const optIds = options
    .map((o) => o.optionItemId)
    .sort()
    .join(",");
  return `${menuItemId}::${optIds}::${note.trim().toLowerCase()}`;
}

export function PosClient({ initialItems }: { initialItems: PosMenuItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState<PosMenuItem[]>(initialItems);
  const [selectedCategory, setSelectedCategory] = useState("Tous");

  // État modale configurateur POS
  const [configuringProduct, setConfiguringProduct] = useState<PosMenuItem | null>(null);
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [modalItemNote, setModalItemNote] = useState("");

  // État du ticket en cours
  const [lines, setLines] = useState<TicketLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [source, setSource] = useState<"POS_SUR_PLACE" | "POS_A_EMPORTER">("POS_SUR_PLACE");
  const [paymentMethod, setPaymentMethod] = useState<"CB" | "ESPECES" | "TICKET_RESTO">("CB");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stockoutBanner, setStockoutBanner] = useState<string[] | null>(null);

  // Dernier ticket validé (pour impression @media print)
  const [lastReceipt, setLastReceipt] = useState<ConfirmedTicket | null>(null);

  // Modale Validateur Code Promo Client
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [promoInput, setPromoInput] = useState("FS-DEMO26");
  const [promoResult, setPromoResult] = useState<{
    code: string;
    rewardLabel: string;
    status: string;
    customerEmail: string;
  } | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  const filteredItems =
    selectedCategory === "Tous"
      ? items
      : items.filter((i) => i.category === selectedCategory);

  const appendLineToTicket = (
    product: PosMenuItem,
    unitPriceCents: number,
    selectedOptions: PosSelectedOption[],
    itemNote: string
  ) => {
    const lineKey = buildPosLineKey(product.id, selectedOptions, itemNote);
    setLines((prev) => {
      const existing = prev.find((l) => l.lineKey === lineKey);
      if (existing) {
        if (
          product.stockQuantity !== null &&
          existing.quantity >= product.stockQuantity
        ) {
          return prev;
        }
        return prev.map((l) =>
          l.lineKey === lineKey ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          lineKey,
          menuItemId: product.id,
          name: product.name,
          priceCents: unitPriceCents,
          quantity: 1,
          maxStock: product.stockQuantity,
          selectedOptions,
          itemNote,
        },
      ];
    });
  };

  const handleProductClick = (product: PosMenuItem) => {
    if (!product.isAvailable || product.stockQuantity === 0) return;

    const groups = product.optionGroups || [];
    if (groups.length > 0) {
      const defaults: Record<string, string[]> = {};
      for (const g of groups) {
        if (g.isRequired && g.items.length > 0) {
          defaults[g.id] = [g.items[0].id];
        } else {
          defaults[g.id] = [];
        }
      }
      setSelectedByGroup(defaults);
      setModalItemNote("");
      setConfiguringProduct(product);
      return;
    }

    appendLineToTicket(product, product.priceCents, [], "");
  };

  const toggleModalOption = (group: PosOptionGroup, optionId: string) => {
    setSelectedByGroup((prev) => {
      const current = prev[group.id] || [];
      if (group.type === "SINGLE") {
        return { ...prev, [group.id]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      }
      if (group.maxSelections && current.length >= group.maxSelections) {
        return prev;
      }
      return { ...prev, [group.id]: [...current, optionId] };
    });
  };

  const configuredPosModal = useMemo(() => {
    if (!configuringProduct) {
      return { options: [] as PosSelectedOption[], totalCents: 0 };
    }
    const groups = configuringProduct.optionGroups || [];
    const chosen: PosSelectedOption[] = [];
    let extra = 0;

    for (const grp of groups) {
      const picked = selectedByGroup[grp.id] || [];
      for (const opt of grp.items) {
        if (picked.includes(opt.id)) {
          chosen.push({
            optionItemId: opt.id,
            groupName: grp.name,
            itemName: opt.name,
            priceCents: opt.priceCents,
          });
          extra += opt.priceCents;
        }
      }
    }
    return {
      options: chosen,
      totalCents: configuringProduct.priceCents + extra,
    };
  }, [configuringProduct, selectedByGroup]);

  const handleConfirmPosModal = () => {
    if (!configuringProduct) return;
    appendLineToTicket(
      configuringProduct,
      configuredPosModal.totalCents,
      configuredPosModal.options,
      modalItemNote.trim()
    );
    setConfiguringProduct(null);
  };

  const updateLineQty = (lineKey: string, nextQty: number) => {
    if (nextQty <= 0) {
      setLines((prev) => prev.filter((l) => l.lineKey !== lineKey));
      return;
    }
    setLines((prev) =>
      prev.map((l) => {
        if (l.lineKey !== lineKey) return l;
        if (l.maxStock !== null && nextQty > l.maxStock) return l;
        return { ...l, quantity: nextQty };
      })
    );
  };

  const totalCents = lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0);

  const handleCheckout = async () => {
    if (lines.length === 0) return;
    setError(null);
    setStockoutBanner(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/pos/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim() || "Client Comptoir",
          source,
          paymentMethod,
          notes,
          items: lines.map((l) => ({
            menuItemId: l.menuItemId,
            quantity: l.quantity,
            selectedOptions: l.selectedOptions,
            itemNote: l.itemNote,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de l'encaissement.");
      } else {
        setItems((prev) =>
          prev.map((prod) => {
            const orderedQty = lines
              .filter((l) => l.menuItemId === prod.id)
              .reduce((s, l) => s + l.quantity, 0);
            const autoDisabled =
              Array.isArray(data.autoDisabledDishes) &&
              data.autoDisabledDishes.includes(prod.name);

            if (orderedQty === 0 && !autoDisabled) return prod;
            const nextStock =
              prod.stockQuantity !== null
                ? Math.max(0, prod.stockQuantity - orderedQty)
                : null;
            return {
              ...prod,
              stockQuantity: nextStock,
              isAvailable: autoDisabled ? false : nextStock === null ? true : nextStock > 0,
            };
          })
        );

        if (Array.isArray(data.autoDisabledDishes) && data.autoDisabledDishes.length > 0) {
          setStockoutBanner(data.autoDisabledDishes);
        }

        setLastReceipt(data.order);
        setLines([]);
        setCustomerName("");
        setNotes("");
        router.refresh();
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoMsg(null);
    const res = await fetch(
      `/api/pos/promocodes?code=${encodeURIComponent(promoInput.trim().toUpperCase())}`
    );
    const data = await res.json();
    if (!res.ok) {
      setPromoResult(null);
      setPromoMsg(data.error || "Code introuvable.");
    } else {
      setPromoResult(data.promo);
    }
  };

  const handleConsumePromo = async () => {
    if (!promoResult) return;
    const res = await fetch("/api/pos/promocodes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: promoResult.code }),
    });
    const data = await res.json();
    if (res.ok) {
      setPromoResult(data.promo);
      setPromoMsg("✅ Code validé et marqué comme UTILISÉ !");
    } else {
      setPromoMsg(data.error || "Erreur.");
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* =====================================================================
          ZONE IMPRESSION TICKET DE CAISSE (@media print uniquement)
      ===================================================================== */}
      {lastReceipt && (
        <div className="hidden print-only p-4 font-mono text-xs text-black max-w-xs mx-auto space-y-2">
          <div className="text-center border-b border-dashed border-black pb-2">
            <p className="font-bold text-base">FOOD STREET ÉVRY</p>
            <p>14 Place du 19 Mars 1962, 91000 Évry</p>
            <p>Tél : 09 73 10 22 44</p>
          </div>
          <div className="border-b border-dashed border-black pb-2">
            <p className="font-bold text-lg">TICKET {lastReceipt.orderNumber}</p>
            <p>Client : {lastReceipt.customerName}</p>
            <p>
              Mode : {lastReceipt.source === "POS_SUR_PLACE" ? "SUR PLACE" : "À EMPORTER"} •{" "}
              {lastReceipt.paymentMethod}
            </p>
            <p>Date : {new Date(lastReceipt.createdAt).toLocaleString("fr-FR")}</p>
          </div>
          <div className="space-y-1.5 border-b border-dashed border-black pb-2">
            {lastReceipt.items.map((it, idx) => {
              const opts = Array.isArray(it.selectedOptionsJson)
                ? it.selectedOptionsJson
                : [];
              return (
                <div key={idx} className="space-y-0.5">
                  <div className="flex justify-between font-bold">
                    <span>
                      {it.quantity}x {it.name}
                    </span>
                    <span>{formatEuros(it.priceCents * it.quantity)}</span>
                  </div>
                  {opts.map((o, oi) => (
                    <p key={oi} className="text-[10px] pl-3">
                      + {o.itemName}
                    </p>
                  ))}
                  {it.itemNote && (
                    <p className="text-[10px] pl-3 italic">Note: {it.itemNote}</p>
                  )}
                </div>
              );
            })}
          </div>
          {lastReceipt.notes && <p>Note cuisine : {lastReceipt.notes}</p>}
          <div className="flex justify-between font-bold text-sm pt-1">
            <span>TOTAL TTC</span>
            <span>{formatEuros(lastReceipt.totalCents)}</span>
          </div>
          <p className="text-center pt-3 text-[10px]">
            Merci de votre visite chez Food Street !
          </p>
        </div>
      )}

      {/* =====================================================================
          INTERFACE SPLIT-SCREEN TACTILE (70% CATALOGUE / 30% TICKET)
      ===================================================================== */}
      <div className="no-print flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* COLONNE GAUCHE (70% -> 8 cols) : Catégories + Grille Produits Tactile */}
        <div className="lg:col-span-8 flex flex-col h-full overflow-hidden p-5 space-y-4">
          {stockoutBanner && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span>
                  Rupture ingrédient critique : les plats suivants ont été auto-désactivés :{" "}
                  {stockoutBanner.join(", ")}
                </span>
              </div>
              <button onClick={() => setStockoutBanner(null)} className="text-red-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Barre supérieure Caisse */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-bold text-xl text-slate-900">
                Caisse Tactile (POS)
              </h1>
              <p className="text-xs text-slate-500">
                Touchez un plat pour configurer ses options (Formule, Sauces, Sans ingrédient, Suppléments, Boisson)
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPromoModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-2 shadow-2xs transition-colors"
            >
              <TicketCheck className="w-4 h-4 text-[#C8232C]" />
              <span>Valider un Code Promo Client</span>
            </button>
          </div>

          {/* Gros boutons de catégories */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 flex-shrink-0">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                    active
                      ? "bg-[#C8232C] text-white shadow-xs"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Grille Produits scrollable */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredItems.map((product) => {
                const isOut = !product.isAvailable || product.stockQuantity === 0;
                const isLow =
                  product.stockQuantity !== null &&
                  product.stockQuantity > 0 &&
                  product.stockQuantity <= product.lowStockAlert;
                const hasOpts = (product.optionGroups?.length || 0) > 0;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={isOut}
                    onClick={() => handleProductClick(product)}
                    className={`group text-left rounded-2xl bg-white border p-2.5 flex flex-col justify-between transition-all ${
                      isOut
                        ? "opacity-45 border-red-200 cursor-not-allowed"
                        : "border-slate-200/80 hover:border-[#C8232C] hover:shadow-md active:scale-[0.98]"
                    }`}
                  >
                    <div>
                      <div className="relative h-28 w-full rounded-xl overflow-hidden bg-slate-100">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            isOut
                              ? "bg-red-600 text-white"
                              : isLow
                              ? "bg-amber-500 text-white"
                              : "bg-slate-900/80 text-white backdrop-blur-xs"
                          }`}
                        >
                          {isOut
                            ? "RUPTURE"
                            : product.stockQuantity === null
                            ? "Stock ∞"
                            : `Stock: ${product.stockQuantity}`}
                        </span>
                        {hasOpts && !isOut && (
                          <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                            Options / Sauces
                          </span>
                        )}
                      </div>

                      <p className="font-bold text-xs sm:text-sm text-slate-900 mt-2 line-clamp-2 leading-snug">
                        {product.name}
                      </p>
                    </div>

                    <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="font-extrabold text-sm text-[#C8232C]">
                        {formatEuros(product.priceCents)}
                      </span>
                      <span className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-[#C8232C] group-hover:text-white text-slate-700 flex items-center justify-center transition-colors">
                        <Plus className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLONNE DROITE (30% -> 4 cols) : Ticket de Caisse & Encaissement */}
        <div className="lg:col-span-4 bg-white border-l border-slate-200/90 flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setSource("POS_SUR_PLACE")}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  source === "POS_SUR_PLACE"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500"
                }`}
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>Sur Place</span>
              </button>
              <button
                type="button"
                onClick={() => setSource("POS_A_EMPORTER")}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  source === "POS_A_EMPORTER"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500"
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>À Emporter</span>
              </button>
            </div>

            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nom client ou N° Bip / Table (optionnel)"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#C8232C]"
            />
          </div>

          {/* Liste des lignes du ticket */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {lines.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-10 space-y-2">
                <ShoppingBag className="w-8 h-8 stroke-[1.5]" />
                <p className="text-xs font-medium">
                  Aucun article sur le ticket en cours
                </p>
              </div>
            ) : (
              lines.map((line) => (
                <div
                  key={line.lineKey}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {line.name}
                      </p>
                      <p className="text-[11px] font-semibold text-[#C8232C]">
                        {formatEuros(line.priceCents)} / u
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateLineQty(line.lineKey, line.quantity - 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-bold text-xs text-slate-900">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateLineQty(line.lineKey, line.quantity + 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateLineQty(line.lineKey, 0)}
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {line.selectedOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-200/60">
                      {line.selectedOptions.map((opt, idx) => (
                        <span
                          key={`${opt.optionItemId}-${idx}`}
                          className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-medium text-slate-700"
                        >
                          {opt.itemName}
                          {opt.priceCents > 0 ? ` (+${formatEuros(opt.priceCents)})` : ""}
                        </span>
                      ))}
                    </div>
                  )}

                  {line.itemNote && (
                    <p className="text-[10px] italic text-amber-700">
                      Note : {line.itemNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          {lastReceipt && (
            <div className="mx-4 mb-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  Ticket <strong>{lastReceipt.orderNumber}</strong> encaissé !
                </span>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimer</span>
              </button>
            </div>
          )}

          {/* Zone de règlement & Validation */}
          <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Note globale ticket (ex: Sur plateau, pressé...)"
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#C8232C]"
            />

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "CB", label: "Carte CB", icon: CreditCard },
                { id: "ESPECES", label: "Espèces", icon: Banknote },
                { id: "TICKET_RESTO", label: "Ticket Resto", icon: Ticket },
              ].map((pm) => {
                const Icon = pm.icon;
                const active = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() =>
                      setPaymentMethod(pm.id as "CB" | "ESPECES" | "TICKET_RESTO")
                    }
                    className={`py-2.5 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                      active
                        ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{pm.label}</span>
                  </button>
                );
              })}
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-bold uppercase text-slate-500">
                Total à encaisser
              </span>
              <span className="text-2xl font-black text-slate-900">
                {formatEuros(totalCents)}
              </span>
            </div>

            <button
              type="button"
              disabled={lines.length === 0 || submitting}
              onClick={handleCheckout}
              className="w-full py-4 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white font-bold text-sm uppercase tracking-wider shadow-sm transition-all disabled:opacity-40"
            >
              {submitting
                ? "Encaissement..."
                : `Valider & Encaisser (${formatEuros(totalCents)})`}
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          MODALE CONFIGURATEUR DE PLAT EN CAISSE POS
      ===================================================================== */}
      {configuringProduct && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Configuration Caisse POS • {configuringProduct.category}
                </span>
                <h3 className="font-bold text-lg">{configuringProduct.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setConfiguringProduct(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {(configuringProduct.optionGroups || []).map((group) => {
                const picked = selectedByGroup[group.id] || [];
                return (
                  <div key={group.id} className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{group.name}</h4>
                        <p className="text-[11px] text-slate-500">
                          {group.type === "SINGLE"
                            ? "1 choix"
                            : group.maxSelections
                            ? `Max ${group.maxSelections} choix (${picked.length}/${group.maxSelections})`
                            : "Choix multiples"}
                        </p>
                      </div>
                      {group.isRequired && (
                        <span className="px-2 py-0.5 rounded bg-red-50 text-[#C8232C] text-[10px] font-bold">
                          REQUIS
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.items.map((opt) => {
                        const isSelected = picked.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleModalOption(group, opt.id)}
                            className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                              isSelected
                                ? "bg-red-50/70 border-[#C8232C] text-slate-900"
                                : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 ${
                                  isSelected
                                    ? "bg-[#C8232C] border-[#C8232C] text-white"
                                    : "border-slate-300 bg-white"
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3" />}
                              </span>
                              <span className="text-xs font-bold truncate">{opt.name}</span>
                            </div>
                            {opt.priceCents > 0 ? (
                              <span className="text-xs font-extrabold text-[#C8232C]">
                                +{formatEuros(opt.priceCents)}
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-emerald-700">
                                0 €
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Note spécifique sur cet article (ex: Bien cuit, sauce à part)
                </label>
                <input
                  type="text"
                  value={modalItemNote}
                  onChange={(e) => setModalItemNote(e.target.value)}
                  placeholder="Instruction cuisine..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#C8232C]"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setConfiguringProduct(null)}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmPosModal}
                className="flex-1 py-3 px-5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>
                  Ajouter au ticket ({formatEuros(configuredPosModal.totalCents)})
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODALE VALIDATEUR CODE PROMO CLIENT EN CAISSE
      ===================================================================== */}
      {promoModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">
                Vérifier un Code Promo Client
              </h3>
              <button
                onClick={() => setPromoModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLookupPromo} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Ex: FS-DEMO26"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white border border-slate-300 font-mono font-bold text-sm uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Rechercher
              </button>
            </form>

            {promoMsg && (
              <p className="text-xs font-semibold text-slate-700 bg-slate-100 p-3 rounded-xl">
                {promoMsg}
              </p>
            )}

            {promoResult && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-black text-lg text-slate-900">
                    {promoResult.code}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      promoResult.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {promoResult.status}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#C8232C]">
                  {promoResult.rewardLabel}
                </p>
                <p className="text-xs text-slate-500">
                  Client : {promoResult.customerEmail}
                </p>
                {promoResult.status === "ACTIVE" && (
                  <button
                    type="button"
                    onClick={handleConsumePromo}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Valider &amp; Marquer comme Utilisé
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
