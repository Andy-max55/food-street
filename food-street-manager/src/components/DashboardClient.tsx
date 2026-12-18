"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  CreditCard,
  QrCode,
  Calendar,
  Printer,
  BarChart2,
  Activity,
  PieChart as PieChartIcon,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatEuros } from "@/lib/prisma";

export interface DashboardRawOrder {
  id: string;
  totalCents: number;
  status: string;
  source: "POS_SUR_PLACE" | "POS_A_EMPORTER" | "CLICK_AND_COLLECT";
  paymentMethod: "ESPECES" | "CB" | "TICKET_RESTO" | "NON_PAYE";
  createdAt: string;
  items: {
    name: string;
    quantity: number;
    priceCents: number;
    selectedOptions?: {
      optionItemId: string;
      groupName: string;
      itemName: string;
      priceCents: number;
    }[];
  }[];
}

export interface DashboardStockAlert {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
  minStockAlert: number;
  isOut: boolean;
}

interface DashboardProps {
  orders: DashboardRawOrder[];
  totalScans: number;
  optInLeads: number;
  totalLeads: number;
  activePromos: number;
  usedPromos: number;
  stockAlerts: DashboardStockAlert[];
}

type PeriodKey = "TODAY" | "WEEK" | "MONTH" | "CUSTOM";
type ChartTypeKey = "BAR" | "AREA" | "DONUT";

const CHART_COLORS = ["#C8232C", "#0F172A", "#F59E0B", "#10B981", "#6366F1", "#EC4899"];

export function DashboardClient({
  orders,
  totalScans,
  optInLeads,
  totalLeads,
  activePromos,
  usedPromos,
  stockAlerts,
}: DashboardProps) {
  const [period, setPeriod] = useState<PeriodKey>("MONTH");
  const [customFrom, setCustomFrom] = useState(
    new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
  );
  const [customTo, setCustomTo] = useState(new Date().toISOString().slice(0, 10));

  // Sélecteurs de forme de diagramme
  const [revenueChartType, setRevenueChartType] = useState<ChartTypeKey>("BAR");
  const [paymentChartType, setPaymentChartType] = useState<ChartTypeKey>("DONUT");

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();

    return orders.filter((o) => {
      if (o.status === "CANCELLED") return false;
      const t = new Date(o.createdAt).getTime();

      if (period === "TODAY") {
        return t >= startOfToday;
      }
      if (period === "WEEK") {
        return t >= now.getTime() - 7 * 24 * 60 * 60 * 1000;
      }
      if (period === "MONTH") {
        return t >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
      }
      const fromMs = new Date(customFrom + "T00:00:00").getTime();
      const toMs = new Date(customTo + "T23:59:59").getTime();
      return t >= fromMs && t <= toMs;
    });
  }, [orders, period, customFrom, customTo]);

  const totalRevenueCents = filteredOrders.reduce((s, o) => s + o.totalCents, 0);
  const orderCount = filteredOrders.length;
  const averageBasketCents =
    orderCount > 0 ? Math.round(totalRevenueCents / orderCount) : 0;

  // Répartition paiements
  const byPayment = useMemo(() => {
    const cb = filteredOrders
      .filter((o) => o.paymentMethod === "CB")
      .reduce((s, o) => s + o.totalCents, 0);
    const especes = filteredOrders
      .filter((o) => o.paymentMethod === "ESPECES")
      .reduce((s, o) => s + o.totalCents, 0);
    const tr = filteredOrders
      .filter((o) => o.paymentMethod === "TICKET_RESTO")
      .reduce((s, o) => s + o.totalCents, 0);
    return { CB: cb, ESPECES: especes, TICKET_RESTO: tr };
  }, [filteredOrders]);

  const paymentChartData = useMemo(
    () => [
      { name: "Carte CB", valueEuros: Number((byPayment.CB / 100).toFixed(2)) },
      { name: "Espèces", valueEuros: Number((byPayment.ESPECES / 100).toFixed(2)) },
      {
        name: "Ticket Resto",
        valueEuros: Number((byPayment.TICKET_RESTO / 100).toFixed(2)),
      },
    ],
    [byPayment]
  );

  // Répartition canaux détaillée
  const byChannel = useMemo(
    () => ({
      SUR_PLACE: filteredOrders.filter((o) => o.source === "POS_SUR_PLACE").length,
      A_EMPORTER: filteredOrders.filter((o) => o.source === "POS_A_EMPORTER").length,
      WEB: filteredOrders.filter((o) => o.source === "CLICK_AND_COLLECT").length,
    }),
    [filteredOrders]
  );

  // Top 5 des plats les plus vendus
  const topDishes = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenueCents: number }>();
    for (const o of filteredOrders) {
      for (const it of o.items) {
        const cur = map.get(it.name) || { name: it.name, qty: 0, revenueCents: 0 };
        cur.qty += it.quantity;
        cur.revenueCents += it.quantity * it.priceCents;
        map.set(it.name, cur);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [filteredOrders]);

  // Top 5 des options / sauces les plus choisies
  const topOptions = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const o of filteredOrders) {
      for (const it of o.items) {
        for (const opt of it.selectedOptions || []) {
          const cur = map.get(opt.itemName) || { name: opt.itemName, count: 0 };
          cur.count += it.quantity;
          map.set(opt.itemName, cur);
        }
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredOrders]);

  // Série quotidienne (7 derniers jours) pour Recharts
  const dailySeries = useMemo(() => {
    const days: {
      label: string;
      key: string;
      revenueCents: number;
      revenueEuros: number;
      ordersCount: number;
    }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("fr-FR", {
        weekday: "short",
        day: "2-digit",
      });
      days.push({ label, key, revenueCents: 0, revenueEuros: 0, ordersCount: 0 });
    }
    for (const o of orders) {
      if (o.status === "CANCELLED") continue;
      const k = o.createdAt.slice(0, 10);
      const target = days.find((d) => d.key === k);
      if (target) {
        target.revenueCents += o.totalCents;
        target.revenueEuros = Number((target.revenueCents / 100).toFixed(2));
        target.ordersCount += 1;
      }
    }
    return days;
  }, [orders]);

  const renderChartTypeSwitcher = (
    current: ChartTypeKey,
    onChange: (val: ChartTypeKey) => void
  ) => (
    <div className="no-print inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
      {[
        { id: "BAR" as const, label: "Barres", icon: BarChart2 },
        { id: "AREA" as const, label: "Courbe", icon: Activity },
        { id: "DONUT" as const, label: "Anneau", icon: PieChartIcon },
      ].map((btn) => {
        const Icon = btn.icon;
        const active = current === btn.id;
        return (
          <button
            key={btn.id}
            type="button"
            onClick={() => onChange(btn.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
              active
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{btn.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="p-6 sm:p-8 space-y-6 print-container">
      {/* En-tête spécifique à l'impression du Rapport Statistiques */}
      <div className="hidden print-only border-b-2 border-black pb-4 mb-6">
        <h1 className="font-black text-2xl">
          RAPPORT STATISTIQUES &amp; PERFORMANCE — FOOD STREET ÉVRY
        </h1>
        <p className="text-xs">
          14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes • Édité le{" "}
          {new Date().toLocaleString("fr-FR")} • Période : {period}
        </p>
      </div>

      {/* Header + Sélecteur de période + Bouton Imprimer Rapport Stats */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl text-slate-900">
            Tableau de Bord &amp; Statistiques Interactives
          </h1>
          <p className="text-xs text-slate-500">
            Analysez votre chiffre d&apos;affaires, vos canaux, vos sauces favorites et vos alertes stocks en temps réel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200/90">
            {[
              { id: "TODAY", label: "Aujourd'hui" },
              { id: "WEEK", label: "7 derniers jours" },
              { id: "MONTH", label: "30 jours" },
              { id: "CUSTOM", label: "Dates" },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id as PeriodKey)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  period === p.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {period === "CUSTOM" && (
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="font-semibold text-slate-800 focus:outline-none"
              />
              <span>→</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="font-semibold text-slate-800 focus:outline-none"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimer / Exécuter le Rapport Stats</span>
          </button>
        </div>
      </div>

      {/* KPIs Principaux */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Chiffre d&apos;Affaires Brut</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-black text-3xl text-slate-900">
            {formatEuros(totalRevenueCents)}
          </p>
          <p className="text-[11px] text-slate-500">
            Panier moyen :{" "}
            <strong className="text-slate-800">{formatEuros(averageBasketCents)}</strong>
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Répartition des Canaux</span>
            <ShoppingBag className="w-4 h-4 text-[#C8232C]" />
          </div>
          <p className="font-black text-3xl text-slate-900">{orderCount} cmd</p>
          <p className="text-[11px] text-slate-500">
            Sur place: <strong className="text-slate-800">{byChannel.SUR_PLACE}</strong> • Emporter:{" "}
            <strong className="text-slate-800">{byChannel.A_EMPORTER}</strong> • Web:{" "}
            <strong className="text-purple-700">{byChannel.WEB}</strong>
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Répartition Paiements</span>
            <CreditCard className="w-4 h-4 text-blue-600" />
          </div>
          <div className="space-y-1 text-xs pt-0.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Carte CB</span>
              <span className="font-bold text-slate-900">{formatEuros(byPayment.CB)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Espèces</span>
              <span className="font-bold text-slate-900">
                {formatEuros(byPayment.ESPECES)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tickets Resto</span>
              <span className="font-bold text-slate-900">
                {formatEuros(byPayment.TICKET_RESTO)}
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Acquisition QR &amp; Club VIP</span>
            <QrCode className="w-4 h-4 text-purple-600" />
          </div>
          <p className="font-black text-3xl text-slate-900">{totalScans} scans</p>
          <p className="text-[11px] text-slate-500">
            <strong className="text-emerald-700">{optInLeads}</strong> opt-in RGPD ({totalLeads} leads) •{" "}
            <strong className="text-slate-800">{activePromos}</strong> codes actifs ({usedPromos} utilisés)
          </p>
        </div>
      </div>

      {/* SECTION GRAPHIQUES INTERACTIFS RECHARTS AVEC SÉLECTEUR DE FORME */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Graphique 1 : Évolution du CA (7 jours) avec switch Bar / Area / Donut */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900">
                Évolution du Chiffre d&apos;Affaires (7 derniers jours)
              </h2>
              <p className="text-xs text-slate-500">
                Changez la forme du diagramme (Barres, Courbe ou Anneau) en 1 clic
              </p>
            </div>
            {renderChartTypeSwitcher(revenueChartType, setRevenueChartType)}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {revenueChartType === "BAR" ? (
                <BarChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" €" />
                  <Tooltip
                    formatter={(val) => [`${Number(val ?? 0).toFixed(2)} €`, "Chiffre d'Affaires"]}
                  />
                  <Bar dataKey="revenueEuros" fill="#C8232C" radius={[8, 8, 0, 0]} />
                </BarChart>
              ) : revenueChartType === "AREA" ? (
                <AreaChart data={dailySeries}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C8232C" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#C8232C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" €" />
                  <Tooltip
                    formatter={(val) => [`${Number(val ?? 0).toFixed(2)} €`, "Chiffre d'Affaires"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenueEuros"
                    stroke="#C8232C"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorRev)"
                  />
                </AreaChart>
              ) : (
                <PieChart>
                  <Pie
                    data={dailySeries.filter((d) => d.revenueEuros > 0)}
                    dataKey="revenueEuros"
                    nameKey="label"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {dailySeries.map((entry, idx) => (
                      <Cell
                        key={entry.key}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${Number(val ?? 0).toFixed(2)} €`, "CA Jour"]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graphique 2 : Répartition par Moyen de Paiement avec switch Bar / Area / Donut */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base text-slate-900">
                Encaissements par Paiement
              </h2>
              <p className="text-xs text-slate-500">CB vs Espèces vs Ticket Resto</p>
            </div>
            {renderChartTypeSwitcher(paymentChartType, setPaymentChartType)}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {paymentChartType === "DONUT" ? (
                <PieChart>
                  <Pie
                    data={paymentChartData}
                    dataKey="valueEuros"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {paymentChartData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${Number(val ?? 0).toFixed(2)} €`, "Montant"]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              ) : paymentChartType === "BAR" ? (
                <BarChart data={paymentChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" €" />
                  <Tooltip
                    formatter={(val) => [`${Number(val ?? 0).toFixed(2)} €`, "Total"]}
                  />
                  <Bar dataKey="valueEuros" fill="#0F172A" radius={[8, 8, 0, 0]} />
                </BarChart>
              ) : (
                <AreaChart data={paymentChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" €" />
                  <Tooltip
                    formatter={(val) => [`${Number(val ?? 0).toFixed(2)} €`, "Total"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="valueEuros"
                    stroke="#0F172A"
                    fill="#CBD5E1"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION BASSE : TOP 5 PLATS, TOP 5 OPTIONS/SAUCES & ALERTES STOCKS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 5 des plats */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
          <div>
            <h2 className="font-bold text-base text-slate-900">
              Top 5 des Plats les plus vendus
            </h2>
            <p className="text-xs text-slate-500">Sur la période sélectionnée</p>
          </div>

          {topDishes.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Aucune vente enregistrée sur la période.
            </p>
          ) : (
            <div className="space-y-2.5">
              {topDishes.map((dish, idx) => (
                <div
                  key={dish.name}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {dish.name}
                      </p>
                      <p className="text-[11px] text-slate-500">{dish.qty} vendu(s)</p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-[#C8232C] whitespace-nowrap">
                    {formatEuros(dish.revenueCents)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top 5 des options / sauces */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-base text-slate-900">
                Top 5 Options, Formules &amp; Sauces
              </h2>
              <p className="text-xs text-slate-500">
                Préférences clients dans le configurateur
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>

          {topOptions.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Les options choisies en caisse ou en ligne apparaîtront ici.
            </p>
          ) : (
            <div className="space-y-2.5">
              {topOptions.map((opt, idx) => (
                <div
                  key={opt.name}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-bold text-slate-800 truncate">
                    #{idx + 1} {opt.name}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                    {opt.count}x
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alertes stocks critiques */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-base text-slate-900">
                Alertes Stocks Critiques
              </h2>
              <p className="text-xs text-slate-500">
                Ingrédients sous le seuil ou en rupture
              </p>
            </div>
            <AlertTriangle className="w-4 h-4 text-[#C8232C]" />
          </div>

          {stockAlerts.length === 0 ? (
            <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
              <p className="text-xs font-bold text-emerald-900">
                Tous les stocks sont optimaux
              </p>
              <p className="text-[11px] text-emerald-700">
                Aucun ingrédient sous le seuil d&apos;alerte.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {stockAlerts.slice(0, 5).map((al) => (
                <div
                  key={al.id}
                  className="p-3 rounded-xl bg-red-50/70 border border-red-200 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{al.name}</p>
                    <p className="text-[11px] text-slate-500">
                      Seuil min : {al.minStockAlert} {al.unit}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      al.isOut
                        ? "bg-red-600 text-white"
                        : "bg-amber-200 text-amber-900"
                    }`}
                  >
                    {al.currentStock} {al.unit}
                  </span>
                </div>
              ))}
              <Link
                href="/stocks"
                className="no-print block text-center py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                Gérer l&apos;Inventaire &amp; les Livraisons →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
