"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Edit3,
  Trash2,
  Power,
  Save,
  X,
  CheckCircle2,
  UploadCloud,
  Image as ImageIcon,
} from "lucide-react";
import { formatEuros } from "@/lib/prisma";

export interface CatalogueItemDTO {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  category: string;
  imageUrl: string;
  isPopular: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  stockQuantity: number | null;
  lowStockAlert: number;
  isAvailable: boolean;
}

const CATEGORIES = [
  "Pizzas",
  "Sandwichs & Naans",
  "Roll'Wichs & Tacos",
  "Snacks & Salades",
  "Desserts & Boissons",
];

export function CatalogueClient({ initialItems }: { initialItems: CatalogueItemDTO[] }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<CatalogueItemDTO[]>(initialItems);
  const [selectedCat, setSelectedCat] = useState("Tous");
  const [toast, setToast] = useState<string | null>(null);

  // État modale édition/création
  const [editing, setEditing] = useState<CatalogueItemDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const filtered =
    selectedCat === "Tous" ? items : items.filter((i) => i.category === selectedCat);

  const handleToggleStockInstant = async (item: CatalogueItemDTO) => {
    const nextAvail = !item.isAvailable;
    const nextStock =
      nextAvail && item.stockQuantity === 0 ? 25 : item.stockQuantity;

    const payload = {
      ...item,
      isAvailable: nextAvail,
      stockQuantity: nextStock,
    };

    const res = await fetch("/api/manager/catalogue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = await res.json();
      setItems((prev) => prev.map((p) => (p.id === item.id ? data.item : p)));
      showToast(
        `${item.name} : ${
          nextAvail ? "EN STOCK (Visible sur le site public)" : "RUPTURE (Masqué du site public)"
        }`
      );
      router.refresh();
    }
  };

  const handlePhotoFileUpload = async (file: File) => {
    if (!editing) return;
    setUploadError(null);
    setUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/manager/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Impossible d'importer la photo.");
      } else {
        setEditing((prev) => (prev ? { ...prev, imageUrl: data.imageUrl } : prev));
        showToast("Photo importée avec succès !");
      }
    } catch {
      setUploadError("Erreur réseau lors de l'import de l'image.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);

    const res = await fetch("/api/manager/catalogue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });

    const data = await res.json();
    setSaving(false);
    if (res.ok) {
      if (editing.id) {
        setItems((prev) => prev.map((p) => (p.id === editing.id ? data.item : p)));
      } else {
        setItems((prev) => [data.item, ...prev]);
      }
      setEditing(null);
      showToast("Produit enregistré et synchronisé sur Neon PostgreSQL !");
      router.refresh();
    } else {
      showToast(data.error || "Erreur.");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Supprimer définitivement "${name}" de la carte ?`)) return;
    const res = await fetch(`/api/manager/catalogue?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setItems((prev) => prev.filter((p) => p.id !== id));
      showToast(`${name} supprimé.`);
      router.refresh();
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

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl text-slate-900">
            Catalogue des Plats &amp; Recettes
          </h1>
          <p className="text-xs text-slate-500">
            Ajoutez ou modifiez vos plats avec import direct de photo. Synchronisation temps réel Caisse POS + Site Public.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setUploadError(null);
            setEditing({
              id: "",
              name: "",
              description: "",
              priceCents: 950,
              category: CATEGORIES[0],
              imageUrl: "/images/menu/pizza-food-street.jpg",
              isPopular: false,
              isVegetarian: false,
              isSpicy: false,
              stockQuantity: 30,
              lowStockAlert: 5,
              isAvailable: true,
            });
          }}
          className="px-4 py-2.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un Plat</span>
        </button>
      </div>

      {/* Filtres */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {["Tous", ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCat(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedCat === cat
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grille Catalogue */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((item) => {
          const isOut = !item.isAvailable || item.stockQuantity === 0;
          const isLow =
            item.stockQuantity !== null &&
            item.stockQuantity > 0 &&
            item.stockQuantity <= item.lowStockAlert;

          return (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-white border border-slate-200/80 flex flex-col justify-between gap-4 shadow-2xs"
            >
              <div className="flex items-start gap-3.5">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-20 h-20 rounded-xl object-cover bg-slate-100 flex-shrink-0 border border-slate-200/60"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#C8232C]">
                      {item.category}
                    </span>
                    <span className="font-extrabold text-sm text-slate-900">
                      {formatEuros(item.priceCents)}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 truncate mt-0.5">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleStockInstant(item)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                    isOut
                      ? "bg-red-100 text-red-700 hover:bg-red-200"
                      : isLow
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>
                    {isOut
                      ? "Rupture (0)"
                      : item.stockQuantity === null
                      ? "En stock (∞)"
                      : `En stock (${item.stockQuantity})`}
                  </span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setUploadError(null);
                      setEditing(item);
                    }}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                    aria-label="Modifier"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id, item.name)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modale Ajout / Modification avec Zone Glisser-Déposer Photo */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveModal}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-lg text-slate-900">
                {editing.id ? "Modifier le plat" : "Nouveau plat Food Street"}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ZONE D'IMPORTATION DE PHOTO DIRECTE (DRAG & DROP + APERÇU INSTANTANÉ) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Photo du plat (JPG, PNG, WEBP • Max 5 Mo) *
              </label>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const droppedFile = e.dataTransfer.files?.[0];
                  if (droppedFile) {
                    handlePhotoFileUpload(droppedFile);
                  }
                }}
                className={`p-4 rounded-2xl border-2 border-dashed transition-all flex items-center gap-4 ${
                  dragActive
                    ? "border-[#C8232C] bg-red-50/40"
                    : "border-slate-300 bg-slate-50/70"
                }`}
              >
                <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-slate-200 flex-shrink-0 border border-slate-300">
                  {editing.imageUrl ? (
                    <img
                      src={editing.imageUrl}
                      alt="Aperçu du plat"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Glissez-déposez une photo ici ou importez depuis votre ordinateur
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handlePhotoFileUpload(file);
                      }
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-[#C8232C] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>
                      {uploadingPhoto ? "Importation en cours..." : "Choisir une photo"}
                    </span>
                  </button>
                </div>
              </div>

              {uploadError && (
                <p className="text-xs font-semibold text-red-600">{uploadError}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nom du plat *
                </label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catégorie *
                </label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-semibold"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Prix TTC (en centimes, ex: 950 = 9,50 €) *
                </label>
                <input
                  type="number"
                  required
                  min={50}
                  value={editing.priceCents}
                  onChange={(e) =>
                    setEditing({ ...editing, priceCents: Number(e.target.value || 0) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Quantité en stock (vide = illimité)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.stockQuantity === null ? "" : editing.stockQuantity}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      stockQuantity:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Illimité"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Seuil alerte stock bas
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.lowStockAlert}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      lowStockAlert: Number(e.target.value || 5),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description de la recette *
                </label>
                <textarea
                  rows={3}
                  required
                  value={editing.description}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  className="w-full p-3 rounded-xl bg-white border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isPopular}
                  onChange={(e) =>
                    setEditing({ ...editing, isPopular: e.target.checked })
                  }
                  className="accent-[#C8232C]"
                />
                <span>Best-Seller / Populaire</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isSpicy}
                  onChange={(e) =>
                    setEditing({ ...editing, isSpicy: e.target.checked })
                  }
                  className="accent-[#C8232C]"
                />
                <span>Épicé</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isVegetarian}
                  onChange={(e) =>
                    setEditing({ ...editing, isVegetarian: e.target.checked })
                  }
                  className="accent-[#C8232C]"
                />
                <span>Végétarien</span>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving || uploadingPhoto}
                className="px-5 py-2.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Enregistrement..." : "Enregistrer"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
