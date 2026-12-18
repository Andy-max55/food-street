"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Truck, Plus, Trash2, CheckCircle2, FileText, PackagePlus } from "lucide-react";
import { formatEuros } from "@/lib/prisma";

export interface DeliveryIngredientOption {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
}

export interface DeliveryDTO {
  id: string;
  supplierName: string;
  deliveryDate: string;
  invoiceRef: string | null;
  totalCostCents: number;
  notes: string | null;
  items: {
    id: string;
    ingredientName: string;
    unit: string;
    quantityReceived: number;
    unitCostCents: number;
  }[];
}

export function LivraisonsClient({
  initialDeliveries,
  ingredients,
}: {
  initialDeliveries: DeliveryDTO[];
  ingredients: DeliveryIngredientOption[];
}) {
  const router = useRouter();
  const [deliveries, setDeliveries] = useState<DeliveryDTO[]>(initialDeliveries);
  const [supplierName, setSupplierName] = useState("");
  const [invoiceRef, setInvoiceRef] = useState("");
  const [totalCostEuros, setTotalCostEuros] = useState("");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState<
    { ingredientId: string; quantityReceived: string; unitCostEuros: string }[]
  >([
    {
      ingredientId: ingredients[0]?.id || "",
      quantityReceived: "10",
      unitCostEuros: "5.00",
    },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAddRow = () => {
    if (ingredients.length === 0) return;
    setRows((prev) => [
      ...prev,
      {
        ingredientId: ingredients[0].id,
        quantityReceived: "5",
        unitCostEuros: "0",
      },
    ]);
  };

  const handleRemoveRow = (idx: number) => {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateRow = (
    idx: number,
    field: "ingredientId" | "quantityReceived" | "unitCostEuros",
    val: string
  ) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const parsedItems = rows
      .map((r) => ({
        ingredientId: r.ingredientId,
        quantityReceived: Number(r.quantityReceived.replace(",", ".")),
        unitCostCents: Math.round(Number((r.unitCostEuros || "0").replace(",", ".")) * 100),
      }))
      .filter((r) => r.ingredientId && r.quantityReceived > 0);

    if (parsedItems.length === 0) {
      setError("Ajoutez au moins un ingrédient avec une quantité positive.");
      setSubmitting(false);
      return;
    }

    const computedTotalCents =
      totalCostEuros.trim() !== ""
        ? Math.round(Number(totalCostEuros.replace(",", ".")) * 100)
        : parsedItems.reduce(
            (s, it) => s + Math.round(it.quantityReceived * it.unitCostCents),
            0
          );

    const res = await fetch("/api/manager/livraisons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierName,
        invoiceRef,
        totalCostCents: computedTotalCents,
        notes,
        items: parsedItems,
      }),
    });

    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error || "Erreur lors de l'enregistrement.");
    } else {
      setToast(
        "✅ Livraison enregistrée ! Les stocks d'ingrédients ont été automatiquement incrémentés."
      );
      setSupplierName("");
      setInvoiceRef("");
      setTotalCostEuros("");
      setNotes("");
      router.refresh();
      window.location.reload();
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-8">
      {toast && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      <div>
        <h1 className="font-bold text-2xl text-slate-900">
          Réception des Livraisons Fournisseurs
        </h1>
        <p className="text-xs text-slate-500">
          Enregistrez vos bons de livraison (Metro, Boucherie Halal, Boissons) : chaque validation incrémente automatiquement les stocks dans Inventaire Pro.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Formulaire Nouvelle Livraison (7 cols) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-5"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <PackagePlus className="w-5 h-5 text-[#C8232C]" />
            <h2 className="font-bold text-base text-slate-900">
              Enregistrer une nouvelle réception de marchandise
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nom du Fournisseur *
              </label>
              <input
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="Ex: Metro Cash & Carry / Boucherie Halal Évry"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                N° Facture / BL
              </label>
              <input
                type="text"
                value={invoiceRef}
                onChange={(e) => setInvoiceRef(e.target.value)}
                placeholder="Ex: FAC-2026-104"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm font-mono text-slate-900"
              />
            </div>
          </div>

          {/* Lignes d'ingrédients reçus */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Ingrédients &amp; Quantités reçues
              </label>
              <button
                type="button"
                onClick={handleAddRow}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter une ligne</span>
              </button>
            </div>

            {rows.map((row, idx) => {
              const selectedIng = ingredients.find((i) => i.id === row.ingredientId);
              return (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                >
                  <div className="sm:col-span-6">
                    <select
                      value={row.ingredientId}
                      onChange={(e) =>
                        handleUpdateRow(idx, "ingredientId", e.target.value)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-900"
                    >
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} (Stock actuel: {ing.currentStock} {ing.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3 flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      required
                      value={row.quantityReceived}
                      onChange={(e) =>
                        handleUpdateRow(idx, "quantityReceived", e.target.value)
                      }
                      placeholder="Qté"
                      className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-900"
                    />
                    <span className="text-[11px] font-semibold text-slate-500">
                      {selectedIng?.unit || "u"}
                    </span>
                  </div>

                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={row.unitCostEuros}
                      onChange={(e) =>
                        handleUpdateRow(idx, "unitCostEuros", e.target.value)
                      }
                      placeholder="Prix/u €"
                      className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-1 flex justify-end">
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Montant Total Facture TTC (€)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={totalCostEuros}
                onChange={(e) => setTotalCostEuros(e.target.value)}
                placeholder="Calculé auto si vide"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Observations / Contrôle température
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Chaîne du froid OK (+3°C)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-slate-900"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white font-bold text-xs sm:text-sm uppercase tracking-wider shadow-xs transition-all"
          >
            {submitting
              ? "Mise à jour des stocks..."
              : "Valider la Livraison & Incrémenter les Stocks"}
          </button>
        </form>

        {/* Historique des Livraisons (5 cols) */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-slate-200/90 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#C8232C]" />
              <span>Historique des Livraisons ({deliveries.length})</span>
            </h2>
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {deliveries.map((del) => (
              <div
                key={del.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">{del.supplierName}</p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(del.deliveryDate).toLocaleDateString("fr-FR")}
                      {del.invoiceRef ? ` • Réf: ${del.invoiceRef}` : ""}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold">
                    {formatEuros(del.totalCostCents)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {del.items.map((it) => (
                    <span
                      key={it.id}
                      className="px-2 py-0.5 rounded-md bg-emerald-100/80 text-emerald-900 font-semibold text-[11px]"
                    >
                      +{it.quantityReceived} {it.unit} {it.ingredientName}
                    </span>
                  ))}
                </div>

                {del.notes && (
                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    <span>{del.notes}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
