"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Check, X, Sparkles, MessageSquare } from "lucide-react";
import { useCart, SelectedDishOption } from "@/components/CartProvider";
import {
  FallbackMenuItem,
  FallbackOptionGroup,
  DEFAULT_OPTION_GROUPS_BY_CATEGORY,
  formatPriceEuros,
} from "@/lib/fallback-data";

const CATEGORIES = [
  "Tous",
  "Pizzas",
  "Sandwichs & Naans",
  "Roll'Wichs & Tacos",
  "Snacks & Salades",
  "Desserts & Boissons",
];

interface MenuInteractiveProps {
  items: FallbackMenuItem[];
  initialCategory?: string;
  layoutIdPrefix?: string;
}

function getShortPreview(description: string): string {
  const clean = description.split(".")[0] || description;
  if (clean.length <= 68) return clean;
  return clean.slice(0, 66).trim() + "…";
}

function resolveOptionGroups(item: FallbackMenuItem): FallbackOptionGroup[] {
  if (item.optionGroups && item.optionGroups.length > 0) {
    return item.optionGroups;
  }
  return DEFAULT_OPTION_GROUPS_BY_CATEGORY[item.category] || [];
}

export function MenuInteractive({
  items,
  initialCategory = "Tous",
  layoutIdPrefix = "menu",
}: MenuInteractiveProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [activeProduct, setActiveProduct] = useState<FallbackMenuItem | null>(null);

  // État du configurateur dans la modale
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [itemNote, setItemNote] = useState("");

  const { addItem } = useCart();

  const filteredItems =
    selectedCategory === "Tous"
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const openProductModal = (item: FallbackMenuItem) => {
    const groups = resolveOptionGroups(item);
    const defaults: Record<string, string[]> = {};
    for (const g of groups) {
      if (g.isRequired && g.items.length > 0) {
        defaults[g.id] = [g.items[0].id];
      } else {
        defaults[g.id] = [];
      }
    }
    setSelectedByGroup(defaults);
    setItemNote("");
    setActiveProduct(item);
  };

  const activeGroups = useMemo(
    () => (activeProduct ? resolveOptionGroups(activeProduct) : []),
    [activeProduct]
  );

  const toggleOption = (group: FallbackOptionGroup, optionId: string) => {
    setSelectedByGroup((prev) => {
      const current = prev[group.id] || [];
      if (group.type === "SINGLE") {
        return { ...prev, [group.id]: [optionId] };
      }
      // MULTIPLE
      if (current.includes(optionId)) {
        return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      }
      if (group.maxSelections && current.length >= group.maxSelections) {
        return prev;
      }
      return { ...prev, [group.id]: [...current, optionId] };
    });
  };

  const configuredSelection = useMemo(() => {
    if (!activeProduct) return { options: [] as SelectedDishOption[], totalCents: 0 };
    const chosen: SelectedDishOption[] = [];
    let extraCents = 0;

    for (const grp of activeGroups) {
      const pickedIds = selectedByGroup[grp.id] || [];
      for (const opt of grp.items) {
        if (pickedIds.includes(opt.id)) {
          chosen.push({
            optionItemId: opt.id,
            groupName: grp.name,
            itemName: opt.name,
            priceCents: opt.priceCents,
          });
          extraCents += opt.priceCents;
        }
      }
    }
    return {
      options: chosen,
      totalCents: activeProduct.priceCents + extraCents,
    };
  }, [activeProduct, activeGroups, selectedByGroup]);

  const handleConfirmModalAdd = () => {
    if (!activeProduct) return;
    addItem({
      menuItemId: activeProduct.id,
      name: activeProduct.name,
      basePriceCents: activeProduct.priceCents,
      priceCents: configuredSelection.totalCents,
      imageUrl: activeProduct.imageUrl,
      selectedOptions: configuredSelection.options,
      itemNote: itemNote.trim(),
    });
    setAddedId(activeProduct.id);
    setActiveProduct(null);
    setTimeout(() => {
      setAddedId((prev) => (prev === activeProduct.id ? null : prev));
    }, 900);
  };

  const handleQuickAddOrOpen = (e: React.MouseEvent, item: FallbackMenuItem) => {
    e.stopPropagation();
    const groups = resolveOptionGroups(item);
    if (groups.length > 0) {
      openProductModal(item);
      return;
    }
    addItem({
      menuItemId: item.id,
      name: item.name,
      basePriceCents: item.priceCents,
      priceCents: item.priceCents,
      imageUrl: item.imageUrl,
    });
    setAddedId(item.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === item.id ? null : prev));
    }, 900);
  };

  return (
    <div className="space-y-8">
      {/* Barre segmentée Apple Glass */}
      <div className="flex items-center overflow-x-auto no-scrollbar pb-1">
        <div className="inline-flex items-center gap-1 p-1.5 rounded-full apple-glass-pill">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                  active ? "text-[#18181B] font-semibold" : "text-[#6B6B68] hover:text-[#18181B]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`${layoutIdPrefix}-segmented-pill`}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    className="absolute inset-0 rounded-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.07)] border border-white"
                  />
                )}
                <span className="relative z-10">{category}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grille de cartes produits en verre Apple Glass */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => {
          const isJustAdded = addedId === item.id;
          const hasOptions = resolveOptionGroups(item).length > 0;
          return (
            <motion.div
              layout
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              key={item.id}
              onClick={() => openProductModal(item)}
              className="group cursor-pointer rounded-3xl apple-glass p-3 flex flex-col justify-between"
            >
              <div>
                <div className="relative h-48 w-full rounded-2xl overflow-hidden bg-[#F3F2EE]">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out"
                  />

                  {item.isPopular && (
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full apple-glass-pill text-[11px] font-semibold text-[#18181B]">
                      Populaire
                    </span>
                  )}
                  {hasOptions && (
                    <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md text-[10px] font-semibold text-white">
                      Personnalisable
                    </span>
                  )}
                </div>

                <div className="px-2 pt-4 pb-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B6B68]">
                    <span>{item.category}</span>
                    {item.isSpicy && <span className="text-[#C8232C] font-medium">Épicé</span>}
                    {item.isVegetarian && <span className="text-emerald-700 font-medium">Végétarien</span>}
                  </div>

                  <h3 className="font-sans font-bold text-base sm:text-lg tracking-[-0.02em] text-[#18181B] mt-1 group-hover:text-[#C8232C] transition-colors">
                    {item.name}
                  </h3>

                  <p className="text-xs text-[#6B6B68] mt-1 line-clamp-2 leading-relaxed">
                    {getShortPreview(item.description)}
                  </p>
                </div>
              </div>

              <div className="px-2 pt-3 pb-1 flex items-center justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="font-sans font-bold text-lg tracking-[-0.02em] text-[#18181B]">
                    {formatPriceEuros(item.priceCents)}
                  </span>
                  <span className="text-[11px] text-[#C8232C] font-semibold">
                    {hasOptions ? "Choisir sauces & options →" : "Voir détail"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleQuickAddOrOpen(e, item)}
                  aria-label={`Personnaliser ou ajouter ${item.name}`}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isJustAdded
                      ? "bg-emerald-600 text-white scale-105"
                      : "bg-white/90 border border-white text-[#18181B] group-hover:bg-[#C8232C] group-hover:text-white shadow-2xs"
                  }`}
                >
                  {isJustAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* =====================================================================
          MODALE CONFIGURATEUR DE PLAT COMPLET (FORMULE, SAUCES, SANS INGRÉDIENT, SUPPLÉMENTS, BOISSONS, DESSERTS)
      ===================================================================== */}
      <AnimatePresence>
        {activeProduct && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveProduct(null)}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-md"
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pointer-events-none">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 14 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className="pointer-events-auto w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white/95 backdrop-blur-2xl border border-white shadow-[0_24px_80px_rgba(0,0,0,0.22)] overflow-hidden text-[#18181B]"
              >
                {/* Header Photo & Titre */}
                <div className="relative h-52 sm:h-60 w-full bg-[#F3F2EE] flex-shrink-0">
                  <img
                    src={activeProduct.imageUrl}
                    alt={activeProduct.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <button
                    type="button"
                    onClick={() => setActiveProduct(null)}
                    className="absolute top-3.5 right-3.5 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#18181B] flex items-center justify-center shadow-md transition-colors"
                    aria-label="Fermer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-4 left-5 right-5 text-white">
                    <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-semibold">
                      100% Halal • {activeProduct.category}
                    </span>
                    <div className="flex items-end justify-between gap-3 mt-2">
                      <h3 className="font-sans font-bold text-xl sm:text-2xl tracking-[-0.02em]">
                        {activeProduct.name}
                      </h3>
                      <span className="font-sans font-extrabold text-xl text-amber-300 whitespace-nowrap">
                        {formatPriceEuros(activeProduct.priceCents)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Corps scrollable avec tous les groupes d'options */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
                  <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed bg-zinc-50 p-3.5 rounded-2xl border border-zinc-200/80">
                    {activeProduct.description}
                  </p>

                  {activeGroups.map((group) => {
                    const picked = selectedByGroup[group.id] || [];
                    return (
                      <div key={group.id} className="space-y-3">
                        <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-2">
                          <div>
                            <h4 className="font-sans font-bold text-sm sm:text-base text-[#18181B]">
                              {group.name}
                            </h4>
                            <p className="text-[11px] text-zinc-500">
                              {group.type === "SINGLE"
                                ? "Sélectionnez 1 choix"
                                : group.maxSelections
                                ? `Jusqu'à ${group.maxSelections} choix possibles (${picked.length}/${group.maxSelections})`
                                : "Plusieurs choix possibles"}
                            </p>
                          </div>
                          {group.isRequired ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#C8232C]/10 text-[#C8232C] text-[10px] font-bold uppercase">
                              Obligatoire
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 text-[10px] font-semibold">
                              Optionnel
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {group.items.map((opt) => {
                            const isSelected = picked.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleOption(group, opt.id)}
                                className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all ${
                                  isSelected
                                    ? "bg-[#C8232C]/8 border-[#C8232C] text-[#18181B] shadow-2xs"
                                    : "bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-800"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`w-5 h-5 rounded-full flex items-center justify-center border flex-shrink-0 ${
                                      isSelected
                                        ? "bg-[#C8232C] border-[#C8232C] text-white"
                                        : "border-zinc-300 bg-white"
                                    }`}
                                  >
                                    {isSelected && <Check className="w-3 h-3" />}
                                  </span>
                                  <span className="text-xs sm:text-sm font-semibold truncate">
                                    {opt.name}
                                  </span>
                                </div>

                                {opt.priceCents > 0 ? (
                                  <span className="text-xs font-bold text-[#C8232C] whitespace-nowrap">
                                    +{formatPriceEuros(opt.priceCents)}
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-medium text-emerald-700">
                                    Inclus
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* Note spécifique pour la cuisine */}
                  <div className="space-y-2 pt-2 border-t border-zinc-100">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-700">
                      <MessageSquare className="w-3.5 h-3.5 text-[#C8232C]" />
                      <span>Instruction spéciale cuisine (optionnel)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={itemNote}
                      onChange={(e) => setItemNote(e.target.value)}
                      placeholder="Ex: Bien cuit, sauce à part, coupé en 2..."
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-zinc-300 text-[#18181B] placeholder:text-zinc-500 text-xs sm:text-sm focus:outline-none focus:border-[#C8232C] focus:ring-4 focus:ring-[#C8232C]/15 transition-all"
                    />
                  </div>
                </div>

                {/* Footer d'action fixe avec prix calculé en temps réel */}
                <div className="p-4 sm:p-5 border-t border-zinc-200 bg-white flex items-center justify-between gap-4">
                  <div className="hidden sm:block">
                    <p className="text-[11px] text-zinc-500 font-medium">
                      Total configuré ({configuredSelection.options.length} option
                      {configuredSelection.options.length > 1 ? "s" : ""})
                    </p>
                    <p className="font-sans font-extrabold text-xl text-[#18181B]">
                      {formatPriceEuros(configuredSelection.totalCents)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleConfirmModalAdd}
                    className="flex-1 py-4 px-6 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.25)]"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      Ajouter au panier • {formatPriceEuros(configuredSelection.totalCents)}
                    </span>
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
