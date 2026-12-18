"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  PackageCheck,
  AlertTriangle,
  Power,
  Plus,
  ClipboardCheck,
  Save,
  Truck,
  BellRing,
  X,
  CheckCircle2,
  History,
} from "lucide-react";

export interface IngredientDTO {
  id: string;
  name: string;
  unit: "kg" | "pièces" | "L" | "portions";
  currentStock: number;
  minStockAlert: number;
  isEssential: boolean;
  isActive: boolean;
  updatedAt: string;
  linkedDishes: {
    id: string;
    name: string;
    isAvailable: boolean;
    quantityRequired: number;
    isCritical: boolean;
  }[];
}

export interface StockMovementDTO {
  id: string;
  ingredientName: string;
  unit: string;
  type: "INVENTORY_COUNT" | "DELIVERY" | "SALE" | "WASTE";
  quantityDelta: number;
  reason: string | null;
  staffName: string;
  createdAt: string;
}

export function StocksClient({
  initialIngredients,
  initialMovements,
  initialAutoDisable,
}: {
  initialIngredients: IngredientDTO[];
  initialMovements: StockMovementDTO[];
  initialAutoDisable: boolean;
}) {
  const router = useRouter();
  const [ingredients, setIngredients] = useState<IngredientDTO[]>(initialIngredients);
  const [autoDisable, setAutoDisable] = useState<boolean>(initialAutoDisable);
  const [inventoryMode, setInventoryMode] = useState<boolean>(false);
  const [inventoryCounts, setInventoryCounts] = useState<Record<string, string>>({});
  const [inventoryReason, setInventoryReason] = useState("Inventaire physique fin de service");
  const [saving, setSaving] = useState(false);

  // Notifications & Alertes
  const [toast, setToast] = useState<string | null>(null);
  const [disabledDishesAlert, setDisabledDishesAlert] = useState<string[]>([]);

  // Modale ajout / édition ingrédient
  const [editingIng, setEditingIng] = useState<{
    id?: string;
    name: string;
    unit: "kg" | "pièces" | "L" | "portions";
    currentStock: number;
    minStockAlert: number;
    isEssential: boolean;
    isActive: boolean;
  } | null>(null);

  const criticalAlerts = ingredients.filter(
    (i) => !i.isActive || i.currentStock <= 0 || i.currentStock <= i.minStockAlert
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const handleToggleAutoDisable = async () => {
    const nextVal = !autoDisable;
    setAutoDisable(nextVal);
    const res = await fetch("/api/manager/stocks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoDisableDishesOnStockout: nextVal }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(
        nextVal
          ? "Auto-désactivation des plats en rupture activée."
          : "Auto-désactivation des plats désactivée (mode manuel)."
      );
      if (Array.isArray(data.disabledDishes) && data.disabledDishes.length > 0) {
        setDisabledDishesAlert(data.disabledDishes);
      }
      router.refresh();
    }
  };

  const handleToggleIngredientActive = async (ing: IngredientDTO) => {
    const nextActive = !ing.isActive;
    const nextStock = nextActive && ing.currentStock <= 0 ? ing.minStockAlert * 2 : ing.currentStock;

    const res = await fetch("/api/manager/stocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: ing.id,
        name: ing.name,
        unit: ing.unit,
        currentStock: nextStock,
        minStockAlert: ing.minStockAlert,
        isEssential: ing.isEssential,
        isActive: nextActive,
      }),
    });

    const data = await res.json();
    if (res.ok) {
      setIngredients((prev) =>
        prev.map((item) =>
          item.id === ing.id
            ? { ...item, isActive: data.ingredient.isActive, currentStock: data.ingredient.currentStock }
            : item
        )
      );
      if (Array.isArray(data.disabledDishes) && data.disabledDishes.length > 0) {
        setDisabledDishesAlert(data.disabledDishes);
      }
      showToast(
        `${ing.name} : ${
          nextActive ? "Activé en stock" : "Mis en RUPTURE"
        }`
      );
      router.refresh();
    }
  };

  const startInventoryMode = () => {
    const map: Record<string, string> = {};
    for (const ing of ingredients) {
      map[ing.id] = String(ing.currentStock);
    }
    setInventoryCounts(map);
    setInventoryMode(true);
  };

  const handleValidateInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const counts = ingredients.map((ing) => ({
      ingredientId: ing.id,
      countedStock: Math.max(0, Number((inventoryCounts[ing.id] || "0").replace(",", "."))),
    }));

    const res = await fetch("/api/manager/stocks", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reason: inventoryReason,
        counts,
      }),
    });

    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      setInventoryMode(false);
      if (Array.isArray(data.disabledDishes) && data.disabledDishes.length > 0) {
        setDisabledDishesAlert(data.disabledDishes);
      }
      showToast("Inventaire physique enregistré et écarts tracés !");
      router.refresh();
      window.location.reload();
    } else {
      showToast(data.error || "Erreur lors de l'inventaire.");
    }
  };

  const handleSaveIngredientModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIng) return;
    setSaving(true);

    const res = await fetch("/api/manager/stocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingIng),
    });

    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      setEditingIng(null);
      if (Array.isArray(data.disabledDishes) && data.disabledDishes.length > 0) {
        setDisabledDishesAlert(data.disabledDishes);
      }
      showToast("Ingrédient enregistré avec succès !");
      router.refresh();
      window.location.reload();
    } else {
      showToast(data.error || "Erreur.");
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* BANDEAU NOTIFICATION AUTO-DÉSACTIVATION DES PLATS */}
      {disabledDishesAlert.length > 0 && (
        <div className="p-4 rounded-2xl bg-red-600 text-white shadow-lg flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <BellRing className="w-5 h-5 flex-shrink-0 mt-0.5 animate-bounce" />
            <div className="space-y-1">
              <p className="font-bold text-sm">
                Auto-Désactivation Temps Réel : {disabledDishesAlert.length} plat(s) retiré(s) de la vente
              </p>
              <p className="text-xs text-red-100">
                Suite à la rupture d&apos;un ingrédient essentiel, ces plats ont été automatiquement désactivés sur la Caisse POS et le Site Public :{" "}
                <strong className="underline">{disabledDishesAlert.join(" • ")}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={() => setDisabledDishesAlert([])}
            className="p-1 rounded-lg bg-red-700 hover:bg-red-800 text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BANDEAU D'ALERTES STOCKS CRITIQUES */}
      {criticalAlerts.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-xs sm:text-sm text-amber-950">
                {criticalAlerts.length} ingrédient(s) sous le seuil d&apos;alerte ou en rupture
              </p>
              <p className="text-xs text-amber-800">
                {criticalAlerts.map((a) => `${a.name} (${a.currentStock} ${a.unit})`).join(" • ")}
              </p>
            </div>
          </div>
          <Link
            href="/livraisons"
            className="px-3.5 py-2 rounded-xl bg-amber-900 hover:bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Réceptionner une Livraison</span>
          </Link>
        </div>
      )}

      {/* Header & Interrupteur Auto-Désactivation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl text-slate-900">
            Inventaire Pro &amp; Stocks Ingrédients
          </h1>
          <p className="text-xs text-slate-500">
            Suivi en temps réel des matières premières, comptage d&apos;inventaire et auto-désactivation des recettes liées.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Interrupteur Auto-Disable */}
          <button
            type="button"
            onClick={handleToggleAutoDisable}
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-all ${
              autoDisable
                ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                : "bg-white border-slate-200 text-slate-600"
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                autoDisable ? "bg-emerald-600 animate-pulse" : "bg-slate-400"
              }`}
            />
            <span>
              Auto-désactiver plats en rupture :{" "}
              <strong>{autoDisable ? "ACTIVÉ" : "DÉSACTIVÉ"}</strong>
            </span>
          </button>

          {!inventoryMode ? (
            <button
              type="button"
              onClick={startInventoryMode}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Mode Inventaire (Comptage)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setInventoryMode(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold"
            >
              Quitter le mode inventaire
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setEditingIng({
                name: "",
                unit: "kg",
                currentStock: 10,
                minStockAlert: 3,
                isEssential: true,
                isActive: true,
              })
            }
            className="px-4 py-2.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvel Ingrédient</span>
          </button>
        </div>
      </div>

      {/* MODE INVENTAIRE (Saisie rapide de tous les stocks comptés) */}
      {inventoryMode && (
        <form
          onSubmit={handleValidateInventory}
          className="p-6 rounded-2xl bg-slate-900 text-white space-y-5 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Feuille de Comptage Physique
              </span>
              <h2 className="font-bold text-lg">
                Saisissez les quantités réellement comptées en chambre froide / réserve
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inventoryReason}
                onChange={(e) => setInventoryReason(e.target.value)}
                placeholder="Motif de l'inventaire"
                className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
              />
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? "Validation..." : "Valider l'Inventaire"}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ingredients.map((ing) => {
              const typedVal = Number((inventoryCounts[ing.id] || "0").replace(",", "."));
              const diff = Number((typedVal - ing.currentStock).toFixed(2));
              return (
                <div
                  key={ing.id}
                  className="p-3.5 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-white truncate">{ing.name}</p>
                    <p className="text-[11px] text-slate-400">
                      Théorique : {ing.currentStock} {ing.unit}
                      {diff !== 0 && (
                        <span
                          className={`ml-1.5 font-bold ${
                            diff > 0 ? "text-emerald-400" : "text-red-400"
                          }`}
                        >
                          ({diff > 0 ? `+${diff}` : diff})
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={inventoryCounts[ing.id] ?? ""}
                      onChange={(e) =>
                        setInventoryCounts((prev) => ({
                          ...prev,
                          [ing.id]: e.target.value,
                        }))
                      }
                      className="w-20 px-2.5 py-1.5 rounded-lg bg-white text-slate-900 font-bold text-xs text-right"
                    />
                    <span className="text-xs text-slate-400 w-10">{ing.unit}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </form>
      )}

      {/* GRILLE DES INGRÉDIENTS AVEC JAUGE DE NIVEAU */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ingredients.map((ing) => {
          const isOut = !ing.isActive || ing.currentStock <= 0;
          const isLow = !isOut && ing.currentStock <= ing.minStockAlert;
          const ratio = Math.min(
            100,
            Math.max(4, Math.round((ing.currentStock / Math.max(1, ing.minStockAlert * 3)) * 100))
          );

          return (
            <div
              key={ing.id}
              className={`p-5 rounded-2xl bg-white border flex flex-col justify-between gap-4 shadow-2xs ${
                isOut
                  ? "border-red-300 bg-red-50/20"
                  : isLow
                  ? "border-amber-300"
                  : "border-slate-200/80"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900">{ing.name}</h3>
                      {ing.isEssential && (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          Essentiel
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Seuil d&apos;alerte : {ing.minStockAlert} {ing.unit}
                    </p>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                      isOut
                        ? "bg-red-100 text-red-800"
                        : isLow
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {ing.currentStock} {ing.unit}
                  </span>
                </div>

                {/* Jauge de niveau */}
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    style={{ width: `${isOut ? 0 : ratio}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      isOut
                        ? "bg-red-600"
                        : isLow
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                    }`}
                  />
                </div>

                {/* Plats liés à cet ingrédient */}
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Impacte {ing.linkedDishes.length} recette(s) :
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {ing.linkedDishes.slice(0, 4).map((d) => (
                      <span
                        key={d.id}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          d.isAvailable
                            ? "bg-slate-100 text-slate-700"
                            : "bg-red-100 text-red-700 line-through"
                        }`}
                      >
                        {d.name}
                      </span>
                    ))}
                    {ing.linkedDishes.length > 4 && (
                      <span className="px-1.5 py-0.5 text-[10px] text-slate-500">
                        +{ing.linkedDishes.length - 4} autres
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleIngredientActive(ing)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                    isOut
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{isOut ? "En Rupture (Réactiver)" : "Actif (Mettre en rupture)"}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setEditingIng({
                      id: ing.id,
                      name: ing.name,
                      unit: ing.unit,
                      currentStock: ing.currentStock,
                      minStockAlert: ing.minStockAlert,
                      isEssential: ing.isEssential,
                      isActive: ing.isActive,
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
                >
                  Ajuster
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* JOURNAL DES MOUVEMENTS DE STOCK */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#C8232C]" />
            <h2 className="font-bold text-base text-slate-900">
              Historique Traçable des Mouvements de Stocks
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Ventes, Livraisons fournisseurs &amp; Inventaires
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2.5 pr-4">Date &amp; Heure</th>
                <th className="py-2.5 pr-4">Ingrédient</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Variation</th>
                <th className="py-2.5 pr-4">Motif / Référence</th>
                <th className="py-2.5 text-right">Opérateur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {initialMovements.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 text-slate-500">
                    {new Date(m.createdAt).toLocaleString("fr-FR")}
                  </td>
                  <td className="py-2.5 pr-4 font-bold text-slate-900">
                    {m.ingredientName}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        m.type === "DELIVERY"
                          ? "bg-emerald-100 text-emerald-800"
                          : m.type === "INVENTORY_COUNT"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {m.type}
                    </span>
                  </td>
                  <td
                    className={`py-2.5 pr-4 font-extrabold ${
                      m.quantityDelta > 0 ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta} {m.unit}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600">{m.reason || "—"}</td>
                  <td className="py-2.5 text-right font-semibold text-slate-700">
                    {m.staffName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODALE AJOUT / ÉDITION INGRÉDIENT */}
      {editingIng && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveIngredientModal}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-lg text-slate-900">
                {editingIng.id ? "Ajuster l'ingrédient" : "Nouvel ingrédient"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingIng(null)}
                className="text-slate-400 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nom de l&apos;ingrédient *
                </label>
                <input
                  type="text"
                  required
                  value={editingIng.name}
                  onChange={(e) =>
                    setEditingIng({ ...editingIng, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-semibold"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unité
                  </label>
                  <select
                    value={editingIng.unit}
                    onChange={(e) =>
                      setEditingIng({
                        ...editingIng,
                        unit: e.target.value as IngredientDTO["unit"],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold"
                  >
                    <option value="kg">kg</option>
                    <option value="pièces">pièces</option>
                    <option value="L">L</option>
                    <option value="portions">portions</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Stock actuel
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={editingIng.currentStock}
                    onChange={(e) =>
                      setEditingIng({
                        ...editingIng,
                        currentStock: Number(e.target.value || 0),
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Seuil alerte
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={editingIng.minStockAlert}
                    onChange={(e) =>
                      setEditingIng({
                        ...editingIng,
                        minStockAlert: Number(e.target.value || 0),
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingIng.isEssential}
                  onChange={(e) =>
                    setEditingIng({ ...editingIng, isEssential: e.target.checked })
                  }
                  className="accent-[#C8232C]"
                />
                <span>
                  Ingrédient essentiel (coupe automatiquement les plats liés en cas de rupture)
                </span>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingIng(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold"
              >
                {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
