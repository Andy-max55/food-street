"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Check } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { FallbackMenuItem, formatPriceEuros } from "@/lib/fallback-data";

export function CulinaryMotionGallery({ items }: { items: FallbackMenuItem[] }) {
  const { addItem } = useCart();
  const [addedId, setAddedId] = useState<string | null>(null);

  // Sélectionner 10 plats phares aux photos uniques et dupliquer la liste pour une boucle infinie fluide
  const showcase = items.slice(0, 10);
  const trackItems = [...showcase, ...showcase];

  const handleQuickAdd = (item: FallbackMenuItem) => {
    addItem({
      menuItemId: item.id,
      name: item.name,
      priceCents: item.priceCents,
      imageUrl: item.imageUrl,
    });
    setAddedId(item.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === item.id ? null : prev));
    }, 1000);
  };

  return (
    <section className="py-6 overflow-hidden pause-flow-on-hover select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-4 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6B68]">
          Galerie Culinaire • Survolez un plat pour l&apos;ajouter en 1 clic
        </span>
        <span className="text-xs font-medium text-[#6B6B68] hidden sm:inline">
          100% Halal • Préparé minute
        </span>
      </div>

      <div className="flex w-max animate-culinary-flow gap-4 px-4">
        {trackItems.map((item, idx) => {
          const isAdded = addedId === item.id;
          return (
            <motion.div
              key={`${item.id}-${idx}`}
              whileHover={{ y: -6, rotateZ: -0.6, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              className="group relative w-64 sm:w-72 rounded-3xl apple-glass p-2.5 flex-shrink-0 cursor-pointer"
            >
              <div className="relative h-40 w-full rounded-2xl overflow-hidden bg-[#F3F2EE]">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

                <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full apple-glass-pill text-[10px] font-semibold text-[#18181B]">
                  {item.category}
                </span>

                <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#18181B]/85 backdrop-blur-md text-[11px] font-bold text-white">
                  {formatPriceEuros(item.priceCents)}
                </span>

                {/* Barre inférieure interactive avec bouton rapide + Panier */}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-white truncate drop-shadow-xs">
                    {item.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(item)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-all shadow-sm flex-shrink-0 ${
                      isAdded
                        ? "bg-emerald-500 text-white"
                        : "bg-white/90 hover:bg-[#C8232C] text-[#18181B] hover:text-white backdrop-blur-md"
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Ajouté</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" />
                        <span>Panier</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
