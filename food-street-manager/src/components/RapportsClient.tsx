"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Printer,
  Download,
  Lock,
  Unlock,
  CheckCircle2,
  Banknote,
  Coins,
  Plus,
  Minus,
  FileText,
  Building2,
  CalendarDays,
  RotateCcw,
} from "lucide-react";
import { formatEuros } from "@/lib/prisma";

export interface CashSessionDTO {
  id: string;
  openedAt: string;
  closedAt: string | null;
  openingFloatCents: number;
  expectedCashCents: number;
  countedCashCents: number | null;
  totalCardCents: number;
  totalTicketRestoCents: number;
  totalRevenueCents: number;
  orderCount: number;
  status: "OPEN" | "CLOSED";
  notes: string | null;
  billetageJson?: Record<string, number> | null;
  openedByName: string;
  closedByName: string | null;
}

export interface MonthlyDayRow {
  date: string;
  ordersCount: number;
  cashCents: number;
  cardCents: number;
  ticketRestoCents: number;
  totalCents: number;
}

export interface EstablishmentSummaryDTO {
  totalRevenueCents: number;
  totalOrdersCount: number;
  cancelledOrdersCount: number;
  usedPromoCount: number;
  totalDeliveriesCount: number;
  totalDeliveriesCostCents: number;
  stockMovementsCount: number;
  reviewsCount: number;
  avgRating: number;
  leadsCount: number;
  categoryBreakdown: {
    category: string;
    qty: number;
    revenueCents: number;
  }[];
}

const BILLETS = [
  { key: "20000", label: "Billet 200 €", cents: 20000 },
  { key: "10000", label: "Billet 100 €", cents: 10000 },
  { key: "5000", label: "Billet 50 €", cents: 5000 },
  { key: "2000", label: "Billet 20 €", cents: 2000 },
  { key: "1000", label: "Billet 10 €", cents: 1000 },
  { key: "500", label: "Billet 5 €", cents: 500 },
];

const PIECES = [
  { key: "200", label: "Pièce 2,00 €", cents: 200 },
  { key: "100", label: "Pièce 1,00 €", cents: 100 },
  { key: "50", label: "Pièce 0,50 €", cents: 50 },
  { key: "20", label: "Pièce 0,20 €", cents: 20 },
  { key: "10", label: "Pièce 0,10 €", cents: 10 },
  { key: "5", label: "Pièce 0,05 €", cents: 5 },
];

type ReportTab = "BILLETAGE" | "Z_CAISSE" | "ETABLISSEMENT" | "MENSUEL";

export function RapportsClient({
  sessions,
  monthlyRows,
  establishmentSummary,
}: {
  sessions: CashSessionDTO[];
  monthlyRows: MonthlyDayRow[];
  establishmentSummary: EstablishmentSummaryDTO;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ReportTab>("BILLETAGE");
  const openSession = sessions.find((s) => s.status === "OPEN") || null;

  // État Billetage
  const [denoms, setDenoms] = useState<Record<string, number>>({
    "20000": 0,
    "10000": 0,
    "5000": 1,
    "2000": 3,
    "1000": 3,
    "500": 2,
    "200": 0,
    "100": 0,
    "50": 0,
    "20": 0,
    "10": 0,
    "5": 0,
  });

  const [openingFloatEuros, setOpeningFloatEuros] = useState("150");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedSessionForZ, setSelectedSessionForZ] = useState<CashSessionDTO | null>(
    sessions[0] || null
  );

  const countedCashCents = useMemo(() => {
    let sum = 0;
    for (const b of BILLETS) {
      sum += (denoms[b.key] || 0) * b.cents;
    }
    for (const p of PIECES) {
      sum += (denoms[p.key] || 0) * p.cents;
    }
    return sum;
  }, [denoms]);

  const expectedCashCents = openSession ? openSession.expectedCashCents : 0;
  const cashDiffCents = countedCashCents - expectedCashCents;

  const updateDenomCount = (key: string, nextCount: number) => {
    setDenoms((prev) => ({
      ...prev,
      [key]: Math.max(0, Math.min(999, nextCount)),
    }));
  };

  const resetBilletage = () => {
    const empty: Record<string, number> = {};
    for (const b of BILLETS) empty[b.key] = 0;
    for (const p of PIECES) empty[p.key] = 0;
    setDenoms(empty);
  };

  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const cents = Math.round(Number(openingFloatEuros.replace(",", ".")) * 100);
    const res = await fetch("/api/manager/cash-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ openingFloatCents: cents, notes }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setToast("Nouvelle session de caisse ouverte !");
      router.refresh();
      window.location.reload();
    } else {
      setToast(data.error || "Erreur.");
    }
  };

  const handleCloseSessionWithBilletage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openSession) return;
    setLoading(true);
    const res = await fetch("/api/manager/cash-session", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: openSession.id,
        countedCashCents,
        notes,
        billetageJson: denoms,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setToast("Z de Caisse validé avec billetage et session clôturée !");
      router.refresh();
      window.location.reload();
    } else {
      setToast(data.error || "Erreur.");
    }
  };

  const handleExportMonthlyCsv = () => {
    const headers = [
      "Date",
      "Nb_Commandes",
      "Especes_EUR",
      "Carte_CB_EUR",
      "Ticket_Resto_EUR",
      "Total_CA_EUR",
    ];
    const rows = monthlyRows.map((r) => [
      r.date,
      String(r.ordersCount),
      (r.cashCents / 100).toFixed(2),
      (r.cardCents / 100).toFixed(2),
      (r.ticketRestoCents / 100).toFixed(2),
      (r.totalCents / 100).toFixed(2),
    ]);
    const csv =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(";"), ...rows.map((row) => row.join(";"))].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `foodstreet-rapport-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 print-container">
      {toast && (
        <div className="no-print p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header + 4 Sous-Onglets Professionnels */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-bold text-2xl text-slate-900">
            Rapports Financiers, Billetage &amp; Z de Caisse
          </h1>
          <p className="text-xs text-slate-500">
            Food Street Évry • 14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes • Édité le{" "}
            {new Date().toLocaleDateString("fr-FR")}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMonthlyCsv}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-[#C8232C]" />
            <span>Exporter CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer l&apos;onglet actif</span>
          </button>
        </div>
      </div>

      {/* Navigation 4 Sous-Onglets */}
      <div className="no-print flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/90 w-fit">
        {[
          {
            id: "BILLETAGE" as const,
            label: "1. Comptage de Caisse (Billetage)",
            icon: Banknote,
          },
          {
            id: "Z_CAISSE" as const,
            label: "2. Rapport Z de Caisse Détaillé",
            icon: FileText,
          },
          {
            id: "ETABLISSEMENT" as const,
            label: "3. Rapport d'Établissement",
            icon: Building2,
          },
          {
            id: "MENSUEL" as const,
            label: "4. Rapport Statistiques & Mensuel",
            icon: CalendarDays,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all ${
                active
                  ? "bg-[#C8232C] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          ONGLET 1 : COMPTAGE DE CAISSE INTELLIGENT (BILLETAGE)
      ===================================================================== */}
      {activeTab === "BILLETAGE" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Grille Billetage Billets + Pièces (8 cols) */}
          <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-slate-200/90 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-bold text-lg text-slate-900">
                  Calculateur Visuel de Billetage (Fin de Service)
                </h2>
                <p className="text-xs text-slate-500">
                  Comptez vos billets et pièces dans le tiroir-caisse : le total et l&apos;écart se mettent à jour en direct.
                </p>
              </div>
              <button
                type="button"
                onClick={resetBilletage}
                className="no-print px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Remettre à zéro</span>
              </button>
            </div>

            {/* Section Billets */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                <Banknote className="w-4 h-4" />
                <span>Billets en Euros (200 € à 5 €)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {BILLETS.map((b) => {
                  const qty = denoms[b.key] || 0;
                  return (
                    <div
                      key={b.key}
                      className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">
                          {b.label}
                        </span>
                        <span className="font-extrabold text-xs text-emerald-700">
                          {formatEuros(qty * b.cents)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateDenomCount(b.key, qty - 1)}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={qty}
                          onChange={(e) =>
                            updateDenomCount(b.key, Number(e.target.value || 0))
                          }
                          className="w-full py-1.5 rounded-lg bg-white border border-slate-300 text-center font-bold text-sm text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => updateDenomCount(b.key, qty + 1)}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section Pièces */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800">
                <Coins className="w-4 h-4" />
                <span>Pièces en Euros (2,00 € à 0,05 €)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {PIECES.map((p) => {
                  const qty = denoms[p.key] || 0;
                  return (
                    <div
                      key={p.key}
                      className="p-3.5 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">
                          {p.label}
                        </span>
                        <span className="font-extrabold text-xs text-amber-800">
                          {formatEuros(qty * p.cents)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateDenomCount(p.key, qty - 1)}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={qty}
                          onChange={(e) =>
                            updateDenomCount(p.key, Number(e.target.value || 0))
                          }
                          className="w-full py-1.5 rounded-lg bg-white border border-slate-300 text-center font-bold text-sm text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => updateDenomCount(p.key, qty + 1)}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Synthèse Comparative & Clôture Z de Caisse (4 cols) */}
          <div className="lg:col-span-4 p-6 rounded-2xl bg-white border border-slate-200/90 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-slate-900">
                Bilan du Tiroir-Caisse
              </h2>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                  openSession
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {openSession ? (
                  <>
                    <Unlock className="w-3 h-3" />
                    <span>SESSION OUVERTE</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3" />
                    <span>FERMÉE</span>
                  </>
                )}
              </span>
            </div>

            {openSession ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fond de caisse ouverture</span>
                    <span className="font-bold text-slate-900">
                      {formatEuros(openSession.openingFloatCents)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ventes espèces encaissées</span>
                    <span className="font-bold text-slate-900">
                      {formatEuros(
                        openSession.expectedCashCents - openSession.openingFloatCents
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                    <span className="font-bold text-slate-700">
                      Espèces Attendues
                    </span>
                    <span className="font-black text-slate-900">
                      {formatEuros(expectedCashCents)}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400">
                      Espèces Comptées (Billetage)
                    </span>
                    <span className="font-black text-2xl text-white">
                      {formatEuros(countedCashCents)}
                    </span>
                  </div>

                  {/* Badge Écart de Caisse */}
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Écart de Caisse</span>
                    {cashDiffCents === 0 ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-xs">
                        Exact 0,00 €
                      </span>
                    ) : cashDiffCents > 0 ? (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-xs">
                        Excédent +{formatEuros(cashDiffCents)}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-red-500 text-white font-extrabold text-xs">
                        Manquant {formatEuros(cashDiffCents)}
                      </span>
                    )}
                  </div>
                </div>

                <form
                  onSubmit={handleCloseSessionWithBilletage}
                  className="no-print space-y-3 pt-2"
                >
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Observations de clôture (Z de Caisse)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex: Dépôt coffre, RAS..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white font-bold text-xs uppercase tracking-wider shadow-xs"
                  >
                    {loading
                      ? "Validation en cours..."
                      : "Valider le Billetage & Clôturer le Z de Caisse"}
                  </button>
                </form>
              </div>
            ) : (
              <form onSubmit={handleOpenSession} className="space-y-4">
                <p className="text-xs text-slate-500">
                  La caisse est actuellement fermée. Saisissez le fond de caisse pour ouvrir une nouvelle session.
                </p>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Fond de caisse initial (€) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={openingFloatEuros}
                    onChange={(e) => setOpeningFloatEuros(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider"
                >
                  {loading ? "Ouverture..." : "Ouvrir la Session de Caisse"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          ONGLET 2 : RAPPORT DE CAISSE DÉTAILLÉ (Z DE CAISSE)
      ===================================================================== */}
      {activeTab === "Z_CAISSE" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Liste des sessions (4 cols) */}
          <div className="no-print lg:col-span-4 p-5 rounded-2xl bg-white border border-slate-200/90 space-y-3">
            <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider">
              Sélectionner une Session (Z)
            </h2>
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {sessions.map((s) => {
                const active = selectedSessionForZ?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSessionForZ(s)}
                    className={`w-full text-left p-3.5 rounded-xl border text-xs transition-all ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">
                        {new Date(s.openedAt).toLocaleDateString("fr-FR")}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          s.status === "OPEN"
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <p className="mt-1 opacity-80">
                      CA : <strong>{formatEuros(s.totalRevenueCents)}</strong> •{" "}
                      {s.orderCount} tickets
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fiche Z de Caisse imprimable (8 cols) */}
          <div className="lg:col-span-8 p-7 rounded-2xl bg-white border border-slate-200/90 space-y-6">
            {selectedSessionForZ ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8232C]">
                      TICKET Z DE CAISSE OFFICIEL — FOOD STREET ÉVRY
                    </span>
                    <h2 className="font-black text-xl text-slate-900 mt-0.5">
                      Session du{" "}
                      {new Date(selectedSessionForZ.openedAt).toLocaleString("fr-FR")}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Ouverte par : <strong>{selectedSessionForZ.openedByName}</strong>
                      {selectedSessionForZ.closedByName
                        ? ` • Clôturée par : ${selectedSessionForZ.closedByName} le ${new Date(
                            selectedSessionForZ.closedAt!
                          ).toLocaleString("fr-FR")}`
                        : " • Session en cours"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="no-print px-4 py-2.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold inline-flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimer le Z de Caisse</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Chiffre d&apos;Affaires TTC</p>
                    <p className="font-black text-lg text-slate-900 mt-0.5">
                      {formatEuros(selectedSessionForZ.totalRevenueCents)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">TVA Estimée (10% Restauration)</p>
                    <p className="font-bold text-lg text-slate-800 mt-0.5">
                      {formatEuros(
                        Math.round(selectedSessionForZ.totalRevenueCents / 11)
                      )}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Total HT Estimé</p>
                    <p className="font-bold text-lg text-slate-800 mt-0.5">
                      {formatEuros(
                        selectedSessionForZ.totalRevenueCents -
                          Math.round(selectedSessionForZ.totalRevenueCents / 11)
                      )}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Encaissements Carte CB</p>
                    <p className="font-bold text-base text-slate-900 mt-0.5">
                      {formatEuros(selectedSessionForZ.totalCardCents)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Encaissements Tickets Resto</p>
                    <p className="font-bold text-base text-slate-900 mt-0.5">
                      {formatEuros(selectedSessionForZ.totalTicketRestoCents)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-500">Tickets Validés / Annulés</p>
                    <p className="font-bold text-base text-slate-900 mt-0.5">
                      {selectedSessionForZ.orderCount} validés •{" "}
                      {establishmentSummary.cancelledOrdersCount} annulés
                    </p>
                  </div>
                </div>

                {/* Détail Caisse Espèces & Écart */}
                <div className="p-4 rounded-xl bg-slate-900 text-white grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <p className="text-slate-400">Fond initial + Ventes Espèces</p>
                    <p className="font-bold text-base mt-0.5">
                      {formatEuros(selectedSessionForZ.expectedCashCents)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Espèces Comptées (Clôture)</p>
                    <p className="font-bold text-base mt-0.5">
                      {selectedSessionForZ.countedCashCents !== null
                        ? formatEuros(selectedSessionForZ.countedCashCents)
                        : "Session ouverte"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Écart de Caisse</p>
                    <p className="font-black text-base text-emerald-400 mt-0.5">
                      {selectedSessionForZ.countedCashCents !== null
                        ? formatEuros(
                            selectedSessionForZ.countedCashCents -
                              selectedSessionForZ.expectedCashCents
                          )
                        : "—"}
                    </p>
                  </div>
                </div>

                {selectedSessionForZ.notes && (
                  <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <strong>Note de session :</strong> {selectedSessionForZ.notes}
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-400">Aucune session disponible.</p>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          ONGLET 3 : RAPPORT D'ÉTABLISSEMENT (SYNTHÈSE GLOBALE)
      ===================================================================== */}
      {activeTab === "ETABLISSEMENT" && (
        <div className="p-7 rounded-2xl bg-white border border-slate-200/90 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8232C]">
                SYNTHÈSE GÉNÉRALE D&apos;EXPLOITATION
              </span>
              <h2 className="font-black text-xl text-slate-900">
                Rapport Complet d&apos;Établissement — Food Street Évry
              </h2>
            </div>

            <div className="no-print flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportMonthlyCsv}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exporter CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimer le Rapport d&apos;Établissement</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-slate-500">Chiffre d&apos;Affaires Global</p>
              <p className="font-black text-2xl text-slate-900 mt-1">
                {formatEuros(establishmentSummary.totalRevenueCents)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {establishmentSummary.totalOrdersCount} commandes servies
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-slate-500">Coût Livraisons Fournisseurs</p>
              <p className="font-black text-2xl text-[#C8232C] mt-1">
                {formatEuros(establishmentSummary.totalDeliveriesCostCents)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {establishmentSummary.totalDeliveriesCount} réceptions •{" "}
                {establishmentSummary.stockMovementsCount} mouvements stock
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-slate-500">Marge Brute Opérationnelle</p>
              <p className="font-black text-2xl text-emerald-700 mt-1">
                {formatEuros(
                  establishmentSummary.totalRevenueCents -
                    establishmentSummary.totalDeliveriesCostCents
                )}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                CA net après achats matières
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-slate-500">Réputation &amp; Fidélité VIP</p>
              <p className="font-black text-2xl text-slate-900 mt-1">
                {establishmentSummary.avgRating} / 5 ★
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {establishmentSummary.leadsCount} membres VIP •{" "}
                {establishmentSummary.usedPromoCount} codes utilisés
              </p>
            </div>
          </div>

          {/* Performance par Catégorie de Produits */}
          <div className="space-y-3 pt-2">
            <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider">
              Performance par Catégorie de Produits
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-2.5 pr-4">Famille / Catégorie</th>
                    <th className="py-2.5 pr-4">Volume vendu</th>
                    <th className="py-2.5 text-right">Chiffre d&apos;Affaires</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {establishmentSummary.categoryBreakdown.map((cat) => (
                    <tr key={cat.category}>
                      <td className="py-3 pr-4 font-bold text-slate-900">
                        {cat.category}
                      </td>
                      <td className="py-3 pr-4 text-slate-700">
                        {cat.qty} article(s)
                      </td>
                      <td className="py-3 text-right font-extrabold text-slate-900">
                        {formatEuros(cat.revenueCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ONGLET 4 : RAPPORT STATISTIQUES & MENSUEL JOUR PAR JOUR
      ===================================================================== */}
      {activeTab === "MENSUEL" && (
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg text-slate-900">
                Suivi Mensuel Jour par Jour (Consolidé Comptabilité)
              </h2>
              <p className="text-xs text-slate-500">
                Récapitulatif quotidien des ventes par mode de règlement
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer le Tableau Mensuel</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Commandes</th>
                  <th className="py-3 pr-4">Espèces</th>
                  <th className="py-3 pr-4">Carte Bancaire (CB)</th>
                  <th className="py-3 pr-4">Tickets Resto</th>
                  <th className="py-3 text-right">Total CA TTC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      Aucune vente enregistrée sur la période.
                    </td>
                  </tr>
                ) : (
                  monthlyRows.map((row) => (
                    <tr key={row.date} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-bold text-slate-900">{row.date}</td>
                      <td className="py-3 pr-4 text-slate-700">{row.ordersCount}</td>
                      <td className="py-3 pr-4 text-slate-700">
                        {formatEuros(row.cashCents)}
                      </td>
                      <td className="py-3 pr-4 text-slate-700">
                        {formatEuros(row.cardCents)}
                      </td>
                      <td className="py-3 pr-4 text-slate-700">
                        {formatEuros(row.ticketRestoCents)}
                      </td>
                      <td className="py-3 text-right font-extrabold text-slate-900">
                        {formatEuros(row.totalCents)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
