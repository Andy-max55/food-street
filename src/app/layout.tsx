import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { prisma } from "@/lib/prisma";
import { CartProvider } from "@/components/CartProvider";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Food Street Évry • Pizzas au Four, Cheese Naans & Roll'Wichs 100% Halal (Gare Bras de Fer)",
  description:
    "Food Street au 14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes (face Gare de Bras de Fer - Évry-Génopole RER D). 100% Halal, Pizzas au four, Sandwichs Cheese Naan, Roll'Wichs, Tacos & Burgers.",
};

async function checkIfAnyMiniGameIsActive(): Promise<boolean> {
  try {
    const activeCount = await prisma.miniGameConfig.count({
      where: { isActive: true },
    });
    return activeCount > 0;
  } catch {
    return false;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const hasActiveGames = await checkIfAnyMiniGameIsActive();

  return (
    <html lang="fr" className={`${jakarta.variable} ${instrumentSerif.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#FBFBF9] text-[#18181B] font-sans antialiased selection:bg-[#C8232C] selection:text-white">
        <CartProvider>
          <Navbar hasActiveGames={hasActiveGames} />
          <CartDrawer />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
