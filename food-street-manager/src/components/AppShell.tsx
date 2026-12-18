"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calculator,
  ClipboardList,
  BarChart3,
  FileSpreadsheet,
  UtensilsCrossed,
  Boxes,
  Truck,
  Megaphone,
  Users,
  Wrench,
  LogOut,
  ExternalLink,
  Bell,
  AlertTriangle,
} from "lucide-react";

export type StaffRoleType = "CASHIER" | "MANAGER" | "SUPER_ADMIN";

function isManagerRole(role: StaffRoleType): boolean {
  return role === "MANAGER" || role === "SUPER_ADMIN";
}

interface AppShellProps {
  staff: {
    name: string;
    email: string;
    role: StaffRoleType;
  } | null;
  pendingOrdersCount: number;
  lowStockAlertsCount?: number;
  lowStockNames?: string[];
  children: React.ReactNode;
}

export function AppShell({
  staff,
  pendingOrdersCount,
  lowStockAlertsCount = 0,
  lowStockNames = [],
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);

  if (pathname === "/login" || !staff) {
    return <>{children}</>;
  }

  const isManager = isManagerRole(staff.role);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] text-[#0F172A]">
      {/* =====================================================================
          SIDEBAR FIXE SAAS PRO (FILTRÉE PAR RÔLE RBAC)
      ===================================================================== */}
      <aside className="no-print w-64 bg-white border-r border-slate-200/90 flex flex-col justify-between flex-shrink-0 sticky top-0 h-screen">
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* En-tête Logo + Cloche Notification Stocks */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 relative">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#C8232C] text-white font-black text-sm flex items-center justify-center shadow-xs">
                FS
              </div>
              <div className="leading-tight">
                <p className="font-bold text-sm text-slate-900">Food Street POS</p>
                <p className="text-[11px] text-slate-500">Gare de Bras de Fer • Évry</p>
              </div>
            </div>

            {isManager && (
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                aria-label="Alertes stocks"
              >
                <Bell className="w-4 h-4" />
                {lowStockAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {lowStockAlertsCount}
                  </span>
                )}
              </button>
            )}

            {notifOpen && isManager && (
              <div className="absolute top-12 left-0 right-0 z-50 p-3.5 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-700 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Alertes Stocks ({lowStockAlertsCount})
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-slate-400 hover:text-white text-[11px]"
                  >
                    Fermer
                  </button>
                </div>
                {lowStockNames.length === 0 ? (
                  <p className="text-slate-300 text-[11px]">
                    Tous les ingrédients sont au-dessus du seuil critique.
                  </p>
                ) : (
                  <ul className="space-y-1 text-[11px] text-slate-200 max-h-40 overflow-y-auto">
                    {lowStockNames.map((n) => (
                      <li key={n} className="truncate">
                        • {n}
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  href="/stocks"
                  onClick={() => setNotifOpen(false)}
                  className="block text-center py-1.5 rounded-lg bg-[#C8232C] text-white font-bold text-[11px]"
                >
                  Ouvrir Inventaire &amp; Stocks →
                </Link>
              </div>
            )}
          </div>

          {/* Section 1 : OPÉRATIONS (Accessible Caissier & Gérant) */}
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Opérations
            </p>

            <Link
              href="/pos"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                pathname === "/pos"
                  ? "bg-[#C8232C] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>Caisse Tactile (POS)</span>
            </Link>

            <Link
              href="/commandes"
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                pathname === "/commandes"
                  ? "bg-[#C8232C] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-3">
                <ClipboardList className="w-4 h-4" />
                <span>Suivi Commandes</span>
              </span>
              {pendingOrdersCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    pathname === "/commandes"
                      ? "bg-white text-[#C8232C]"
                      : "bg-[#C8232C] text-white"
                  }`}
                >
                  {pendingOrdersCount}
                </span>
              )}
            </Link>
          </div>

          {/* Section 2 : PILOTAGE (Uniquement MANAGER & SUPER_ADMIN) */}
          {isManager && (
            <div className="space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Pilotage Gérant
              </p>

              <Link
                href="/dashboard"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  pathname === "/dashboard"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Tableau de Bord &amp; Stats</span>
              </Link>

              <Link
                href="/rapports"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  pathname === "/rapports"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Rapports &amp; Billetage (Z)</span>
              </Link>

              <Link
                href="/catalogue"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  pathname === "/catalogue"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span>Catalogue &amp; Recettes</span>
              </Link>

              <Link
                href="/stocks"
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  pathname === "/stocks"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Boxes className="w-4 h-4" />
                  <span>Inventaire &amp; Stocks</span>
                </span>
                {lowStockAlertsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white">
                    {lowStockAlertsCount}
                  </span>
                )}
              </Link>

              <Link
                href="/livraisons"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  pathname === "/livraisons"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Truck className="w-4 h-4" />
                <span>Livraisons Fournisseurs</span>
              </Link>

              <Link
                href="/marketing"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  pathname === "/marketing"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Megaphone className="w-4 h-4" />
                <span>Marketing, Avis &amp; Jeux</span>
              </Link>

              <Link
                href="/equipe"
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  pathname === "/equipe"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Équipe &amp; Accès PIN</span>
              </Link>
            </div>
          )}

          {/* Section 3 : SYSTÈME & MAINTENANCE (Gérant uniquement) */}
          {isManager && (
            <div className="space-y-1 pt-2 border-t border-slate-100">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Système
              </p>

              <a
                href={process.env.NEXT_PUBLIC_PUBLIC_SITE_URL || "http://localhost:3000"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <span>Site Public (Port 3000)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <Link
                href="/maintenance"
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  pathname === "/maintenance"
                    ? "bg-amber-500/15 text-amber-800 border border-amber-300"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Accès Maintenance (Code)</span>
              </Link>
            </div>
          )}
        </div>

        {/* Pied de Sidebar : Utilisateur connecté + Déconnexion */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">{staff.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{staff.email}</p>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                isManager
                  ? "bg-slate-900 text-white"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {staff.role === "CASHIER" ? "CAISSE" : "GÉRANT"}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl bg-white hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Verrouiller / Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Zone de contenu principale */}
      <main className="flex-1 min-w-0 overflow-y-auto">{children}</main>
    </div>
  );
}
