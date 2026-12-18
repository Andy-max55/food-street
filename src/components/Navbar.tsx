"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingBag, Menu, X, Sparkles } from "lucide-react";
import { FoodStreetLogo } from "@/components/FoodStreetLogo";
import { useCart } from "@/components/CartProvider";

interface NavbarProps {
  hasActiveGames: boolean;
}

export function Navbar({ hasActiveGames }: NavbarProps) {
  const pathname = usePathname();
  const { totalItems, setIsOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="sticky top-3 sm:top-4 z-40 px-3 sm:px-6 pointer-events-none">
      <motion.header
        animate={{
          maxWidth: scrolled ? "1040px" : "1152px",
          paddingTop: scrolled ? "8px" : "12px",
          paddingBottom: scrolled ? "8px" : "12px",
        }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="pointer-events-auto mx-auto w-full rounded-full apple-glass-pill px-4 sm:px-6 flex items-center justify-between gap-4"
      >
        <Link href="/" className="focus:outline-none pl-1">
          <FoodStreetLogo darkText={true} compact={scrolled} />
        </Link>

        {/* Liens Desktop avec Contact smooth-scroll vers #contact */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          <Link
            href="/"
            className={`transition-colors duration-200 ${
              pathname === "/"
                ? "text-[#18181B] font-semibold"
                : "text-[#6B6B68] hover:text-[#18181B]"
            }`}
          >
            Accueil
          </Link>
          <Link
            href="/menu"
            className={`transition-colors duration-200 ${
              pathname === "/menu"
                ? "text-[#18181B] font-semibold"
                : "text-[#6B6B68] hover:text-[#18181B]"
            }`}
          >
            La Carte
          </Link>
          <Link
            href="/commander"
            className={`transition-colors duration-200 ${
              pathname === "/commander"
                ? "text-[#18181B] font-semibold"
                : "text-[#6B6B68] hover:text-[#18181B]"
            }`}
          >
            Click &amp; Collect
          </Link>
          <Link
            href="/avis"
            className={`transition-colors duration-200 ${
              pathname === "/avis"
                ? "text-[#C8232C] font-semibold"
                : "text-[#6B6B68] hover:text-[#18181B]"
            }`}
          >
            Avis &amp; Cadeaux
          </Link>
          <Link
            href="/#contact"
            className="text-[#6B6B68] hover:text-[#18181B] transition-colors duration-200"
          >
            Contact
          </Link>

          {hasActiveGames && (
            <Link
              href="/jeux"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 hover:bg-white text-[#18181B] text-xs font-semibold border border-white transition-all duration-200 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C8232C]" />
              <span>Mini-Jeux</span>
            </Link>
          )}
        </nav>

        {/* Actions droite */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/75 hover:bg-white border border-white/90 text-[#18181B] font-medium text-sm transition-all duration-200 shadow-2xs"
            aria-label="Ouvrir le panier"
          >
            <ShoppingBag className="w-4 h-4 text-[#18181B]" strokeWidth={1.75} />
            <span className="hidden sm:inline">Panier</span>
            <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#18181B] text-white text-xs font-semibold">
              {totalItems}
            </span>
          </button>

          <Link
            href="/menu"
            className="hidden sm:inline-flex items-center px-5 py-2 rounded-full bg-[#C8232C] hover:bg-[#A81B23] text-white font-semibold text-sm hover:-translate-y-0.5 transition-all duration-300 shadow-[0_6px_20px_rgb(200,35,44,0.22)]"
          >
            Commander
          </Link>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2.5 rounded-full bg-white/80 border border-white text-[#18181B]"
            aria-label="Menu mobile"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" strokeWidth={1.75} /> : <Menu className="w-5 h-5" strokeWidth={1.75} />}
          </button>
        </div>
      </motion.header>

      {/* Menu Mobile en verre dépoli */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="pointer-events-auto md:hidden mt-2 mx-auto max-w-md rounded-3xl apple-glass px-4 pt-3 pb-5 space-y-1.5"
          >
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-4 rounded-2xl font-medium text-[#18181B] hover:bg-white/70"
            >
              Accueil
            </Link>
            <Link
              href="/menu"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-4 rounded-2xl font-medium text-[#18181B] hover:bg-white/70"
            >
              La Carte
            </Link>
            <Link
              href="/commander"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-4 rounded-2xl font-medium text-[#18181B] hover:bg-white/70"
            >
              Click &amp; Collect
            </Link>
            <Link
              href="/avis"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-4 rounded-2xl font-semibold text-[#C8232C] bg-white/60"
            >
              Avis &amp; Cadeaux
            </Link>
            <Link
              href="/#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-4 rounded-2xl font-medium text-[#18181B] hover:bg-white/70"
            >
              Contact &amp; Accès
            </Link>
            {hasActiveGames && (
              <Link
                href="/jeux"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 px-4 rounded-2xl font-semibold text-[#18181B] bg-white/60"
              >
                Mini-Jeux Food Street
              </Link>
            )}
            <div className="pt-3 mt-2 border-t border-black/[0.06] flex items-center justify-between px-4 text-xs text-[#6B6B68]">
              <span>14 Pl. du 19 Mars 1962, Évry</span>
              <span>09 73 10 22 44</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
