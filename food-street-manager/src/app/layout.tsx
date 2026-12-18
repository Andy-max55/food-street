import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { getStaffSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Food Street Manager & Caisse POS • Gare de Bras de Fer (Évry)",
  description:
    "Logiciel de Caisse Tactile (POS), Inventaire Pro, Livraisons, Rapports Z de Caisse et Maintenance pour Food Street Évry.",
};

async function getAlertsCounts(): Promise<{
  pendingOrdersCount: number;
  lowStockAlertsCount: number;
  lowStockNames: string[];
}> {
  try {
    const [pendingOrdersCount, allIngredients] = await Promise.all([
      prisma.order.count({
        where: {
          status: { in: ["PENDING", "PREPARING"] },
        },
      }),
      prisma.ingredient.findMany({
        select: {
          name: true,
          unit: true,
          currentStock: true,
          minStockAlert: true,
          isActive: true,
        },
      }),
    ]);

    const lowList = allIngredients.filter(
      (i) => !i.isActive || i.currentStock <= 0 || i.currentStock <= i.minStockAlert
    );

    return {
      pendingOrdersCount,
      lowStockAlertsCount: lowList.length,
      lowStockNames: lowList.map((i) => `${i.name} (${i.currentStock} ${i.unit})`),
    };
  } catch {
    return {
      pendingOrdersCount: 0,
      lowStockAlertsCount: 0,
      lowStockNames: [],
    };
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, counts] = await Promise.all([
    getStaffSession(),
    getAlertsCounts(),
  ]);

  return (
    <html lang="fr" className={inter.variable}>
      <body className="antialiased bg-[#F6F7F9] text-[#0F172A]">
        <AppShell
          staff={
            session
              ? {
                  name: session.name,
                  email: session.email,
                  role: session.role,
                }
              : null
          }
          pendingOrdersCount={counts.pendingOrdersCount}
          lowStockAlertsCount={counts.lowStockAlertsCount}
          lowStockNames={counts.lowStockNames}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
