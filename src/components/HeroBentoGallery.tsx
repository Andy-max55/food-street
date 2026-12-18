"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotatingStamp } from "@/components/RotatingStamp";

const HERO_DISH_SLIDES = [
  {
    src: "/images/menu/sandwich-escalope-chef.jpg",
    label: "Cheese Naan minute",
    price: "8,50 €",
  },
  {
    src: "/images/menu/pizza-food-street.jpg",
    label: "Pizza Food Street au four",
    price: "9,50 €",
  },
  {
    src: "/images/menu/rollwich-bombay.jpg",
    label: "Roll'Wich Tandoori",
    price: "9,50 €",
  },
];

export function HeroBentoGallery() {
  const [dishIdx, setDishIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setDishIdx((prev) => (prev + 1) % HERO_DISH_SLIDES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  const currentDish = HERO_DISH_SLIDES[dishIdx];

  return (
    <div className="relative">
      {/* Badge Rotatif "100% HALAL" en verre dépoli Apple Glass */}
      <div className="absolute -top-6 -right-2 sm:-right-4 z-20">
        <RotatingStamp />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Photo principale Bento : Vraie devanture du restaurant */}
        <div className="col-span-2 group relative h-64 sm:h-72 rounded-3xl overflow-hidden apple-glass p-1.5">
          <div className="relative w-full h-full rounded-[20px] overflow-hidden">
            <img
              src="/images/food-street/devanture-food-street.jpg"
              alt="Devanture Food Street Évry Gare de Bras de Fer"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-out"
            />
            <div className="absolute bottom-3.5 left-3.5 px-3.5 py-1.5 rounded-full apple-glass-pill text-xs font-semibold text-[#18181B]">
              14 Pl. du 19 Mars 1962 • Face RER D Bras de Fer
            </div>
          </div>
        </div>

        {/* Photo secondaire 1 VIVANTE : Alterne toutes les 3,5 secondes avec barre de progression discrète */}
        <div className="group relative h-44 sm:h-48 rounded-3xl overflow-hidden apple-glass p-1.5">
          <div className="relative w-full h-full rounded-[20px] overflow-hidden bg-[#F3F2EE]">
            <AnimatePresence mode="wait">
              <motion.img
                key={currentDish.src}
                src={currentDish.src}
                alt={currentDish.label}
                initial={{ opacity: 0, scale: 1.07 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full object-cover"
              />
            </AnimatePresence>

            {/* Étiquette Apple Glass avec nom du plat et prix */}
            <div className="absolute bottom-3 left-3 right-3 px-3 py-1.5 rounded-2xl apple-glass-pill flex items-center justify-between gap-2 text-[11px] font-semibold text-[#18181B]">
              <span className="truncate">{currentDish.label}</span>
              <span className="text-[#C8232C] font-bold">{currentDish.price}</span>
            </div>

            {/* Petite barre de progression discrète en haut */}
            <div className="absolute top-2.5 left-3 right-3 flex items-center gap-1.5">
              {HERO_DISH_SLIDES.map((s, idx) => (
                <div
                  key={s.src}
                  className="h-1 flex-1 rounded-full bg-white/40 overflow-hidden backdrop-blur-xs"
                >
                  {idx === dishIdx && (
                    <motion.div
                      key={`bar-${dishIdx}`}
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 3.5, ease: "linear" }}
                      className="h-full bg-white rounded-full"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Photo secondaire 2 : Vraie salle intérieure rénovée */}
        <div className="group relative h-44 sm:h-48 rounded-3xl overflow-hidden apple-glass p-1.5">
          <div className="relative w-full h-full rounded-[20px] overflow-hidden">
            <img
              src="/images/food-street/salle-interieur-marbre.jpg"
              alt="Salle intérieure Food Street Évry"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-out"
            />
            <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full apple-glass-pill text-[11px] font-semibold text-[#18181B]">
              Salle rénovée
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
