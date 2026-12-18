"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag, X, Plus, Minus, Trash2, ArrowRight } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { formatPriceEuros } from "@/lib/fallback-data";

export function CartDrawer() {
  const { items, isOpen, setIsOpen, updateQuantity, removeItem, totalCents, totalItems } =
    useCart();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-50 bg-black/25 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-white/90 backdrop-blur-2xl border-l border-white/90 flex flex-col shadow-[0_12px_50px_rgba(0,0,0,0.12)] text-[#18181B]"
          >
            {/* Header */}
            <div className="p-6 border-b border-black/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl apple-glass-pill flex items-center justify-center text-[#18181B]">
                  <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="font-sans font-bold text-lg tracking-[-0.02em] text-[#18181B]">
                    Votre Panier
                  </h2>
                  <p className="text-xs text-[#6B6B68]">
                    Click &amp; Collect • 14 Pl. du 19 Mars 1962 (Évry)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Fermer le panier"
                className="p-2 rounded-full text-[#6B6B68] hover:text-[#18181B] hover:bg-white/80 transition-colors"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Liste des articles */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
                  <div className="w-14 h-14 rounded-3xl apple-glass flex items-center justify-center text-[#6B6B68]">
                    <ShoppingBag className="w-6 h-6" strokeWidth={1.5} />
                  </div>
                  <p className="font-sans text-lg font-bold tracking-[-0.02em] text-[#18181B]">
                    Votre panier est vide
                  </p>
                  <p className="text-sm text-[#6B6B68] max-w-xs">
                    Découvrez nos Pizzas cuites au four, Sandwichs Cheese Naan et Roll&apos;Wichs 100% Halal.
                  </p>
                  <Link
                    href="/menu"
                    onClick={() => setIsOpen(false)}
                    className="mt-2 px-6 py-2.5 rounded-full bg-[#18181B] text-white font-semibold text-sm hover:-translate-y-0.5 transition-all duration-300"
                  >
                    Explorer la carte
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.lineKey}
                    className="flex items-start gap-3.5 p-3.5 rounded-3xl apple-glass border border-zinc-200/80"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-16 h-16 rounded-2xl object-cover flex-shrink-0 bg-[#F3F2EE]"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold text-[#18181B] truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs font-semibold text-[#C8232C] mt-0.5">
                        {formatPriceEuros(item.priceCents)} / u
                      </p>

                      {item.selectedOptions && item.selectedOptions.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {item.selectedOptions.map((opt, idx) => (
                            <span
                              key={`${opt.optionItemId}-${idx}`}
                              className="px-2 py-0.5 rounded-md bg-zinc-100 text-[10px] font-medium text-zinc-700"
                            >
                              {opt.itemName}
                              {opt.priceCents > 0 ? ` (+${formatPriceEuros(opt.priceCents)})` : ""}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.itemNote && (
                        <p className="text-[10px] italic text-amber-700 mt-1">
                          Note : {item.itemNote}
                        </p>
                      )}

                      <div className="flex items-center gap-2 mt-2.5">
                        <button
                          onClick={() => updateQuantity(item.lineKey, item.quantity - 1)}
                          className="w-6 h-6 rounded-full bg-white hover:bg-zinc-100 border border-zinc-300 text-[#18181B] flex items-center justify-center transition-colors shadow-2xs"
                          aria-label="Diminuer la quantité"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold text-[#18181B] w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.lineKey, item.quantity + 1)}
                          className="w-6 h-6 rounded-full bg-white hover:bg-zinc-100 border border-zinc-300 text-[#18181B] flex items-center justify-center transition-colors shadow-2xs"
                          aria-label="Augmenter la quantité"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col items-end justify-between self-stretch py-0.5 pr-1">
                      <button
                        onClick={() => removeItem(item.lineKey)}
                        className="text-[#6B6B68] hover:text-[#C8232C] transition-colors p-1"
                        aria-label="Supprimer l'article"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                      <span className="text-sm font-bold text-[#18181B]">
                        {formatPriceEuros(item.priceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-6 border-t border-black/[0.06] bg-white/90 backdrop-blur-xl space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6B6B68]">Sous-total ({totalItems} articles)</span>
                  <span className="text-xl font-bold tracking-[-0.02em] text-[#18181B]">
                    {formatPriceEuros(totalCents)}
                  </span>
                </div>
                <Link
                  href="/commander"
                  onClick={() => setIsOpen(false)}
                  className="w-full py-3.5 px-6 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-300 shadow-[0_8px_25px_rgb(200,35,44,0.2)]"
                >
                  <span>Commander en Click &amp; Collect</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
