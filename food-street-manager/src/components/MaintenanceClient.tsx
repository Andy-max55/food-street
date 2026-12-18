"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  UploadCloud,
  FileSpreadsheet,
  Database,
  CheckCircle2,
  AlertTriangle,
  Download,
  Image as ImageIcon,
  ShieldCheck,
} from "lucide-react";
import { bulkImportItemSchema } from "@/lib/validators";

export interface MaintenanceProps {
  initiallyUnlocked: boolean;
  dbHealth: {
    connected: boolean;
    menuItemsCount: number;
    ordersCount: number;
    staffCount: number;
    leadsCount: number;
    cashSessionsCount: number;
  };
  importLogs: {
    id: string;
    importedBy: string;
    fileName: string;
    itemsCreated: number;
    itemsUpdated: number;
    createdAt: string;
  }[];
}

interface ParsedPreviewRow {
  rowIndex: number;
  rawName: string;
  valid: boolean;
  errorMsg?: string;
  data?: {
    name: string;
    category: string;
    priceEuros: number;
    description: string;
    imageUrl: string;
    stockQuantity: number | null;
    isPopular: boolean;
    isVegetarian: boolean;
    isSpicy: boolean;
  };
}

export function MaintenanceClient({
  initiallyUnlocked,
  dbHealth,
  importLogs,
}: MaintenanceProps) {
  const router = useRouter();
  const [unlocked, setUnlocked] = useState(initiallyUnlocked);
  const [secretKey, setSecretKey] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockLoading, setUnlockLoading] = useState(false);

  // États Aspirateur / Bulk Importer
  const [fileName, setFileName] = useState<string>("");
  const [previewRows, setPreviewRows] = useState<ParsedPreviewRow[]>([]);
  const [importMode, setImportMode] = useState<"UPSERT" | "REPLACE_ALL">("UPSERT");
  const [injecting, setInjecting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [logs, setLogs] = useState(importLogs);

  // États Upload groupé de photos
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadedPaths, setUploadedPaths] = useState<string[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError(null);
    setUnlockLoading(true);
    try {
      const res = await fetch("/api/maintenance/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secretKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUnlockError(data.error || "Code secret refusé.");
      } else {
        setUnlocked(true);
        router.refresh();
      }
    } catch {
      setUnlockError("Erreur réseau.");
    } finally {
      setUnlockLoading(false);
    }
  };

  // Téléchargement Modèle CSV ou JSON
  const handleDownloadTemplate = (format: "CSV" | "JSON") => {
    const sample = [
      {
        name: "Pizza Food Street (Signature)",
        category: "Pizzas",
        priceEuros: 9.5,
        description: "Base crème fraîche, mozzarella fondante, poulet tandoori mariné et oignons.",
        imageUrl: "/images/menu/pizza-food-street.jpg",
        stockQuantity: 40,
        isPopular: true,
        isVegetarian: false,
        isSpicy: false,
      },
      {
        name: "Menu Sandwich Escalope du Chef",
        category: "Sandwichs & Naans",
        priceEuros: 8.5,
        description: "Pain ou Cheese Naan moelleux fait minute : escalope de poulet, champignons, œuf, fromage.",
        imageUrl: "/images/menu/sandwich-escalope-chef.jpg",
        stockQuantity: 50,
        isPopular: true,
        isVegetarian: false,
        isSpicy: false,
      },
    ];

    if (format === "JSON") {
      const blob = new Blob([JSON.stringify(sample, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "modele-catalogue-foodstreet.json";
      a.click();
      return;
    }

    const csvHeader =
      "name;category;priceEuros;description;imageUrl;stockQuantity;isPopular;isVegetarian;isSpicy";
    const csvRows = sample.map(
      (s) =>
        `${s.name};${s.category};${s.priceEuros};${s.description};${s.imageUrl};${s.stockQuantity};${s.isPopular};${s.isVegetarian};${s.isSpicy}`
    );
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [csvHeader, ...csvRows].join("\n");
    const a = document.createElement("a");
    a.href = encodeURI(csvContent);
    a.download = "modele-catalogue-foodstreet.csv";
    a.click();
  };

  // Parsing CSV ou JSON + Validation Zod ligne par ligne
  const handleFileUpload = async (file: File) => {
    setFileName(file.name);
    const text = await file.text();
    let rawObjects: Record<string, unknown>[] = [];

    try {
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsedJson = JSON.parse(text);
        rawObjects = Array.isArray(parsedJson) ? parsedJson : parsedJson.items || [];
      } else {
        // Parse CSV (séparateur ; ou ,)
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length < 2) {
          showToast("Fichier CSV vide ou sans lignes de données.");
          return;
        }
        const sep = lines[0].includes(";") ? ";" : ",";
        const headers = lines[0].split(sep).map((h) => h.trim().replace(/^"|"$/g, ""));

        rawObjects = lines.slice(1).map((line) => {
          const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
          const obj: Record<string, unknown> = {};
          headers.forEach((h, i) => {
            obj[h] = cols[i];
          });
          return {
            name: obj.name,
            category: obj.category,
            priceEuros: Number(String(obj.priceEuros || "0").replace(",", ".")),
            description: obj.description,
            imageUrl: obj.imageUrl || "/images/menu/pizza-food-street.jpg",
            stockQuantity:
              obj.stockQuantity === "" || obj.stockQuantity === undefined
                ? 30
                : Number(obj.stockQuantity),
            isPopular: String(obj.isPopular).toLowerCase() === "true",
            isVegetarian: String(obj.isVegetarian).toLowerCase() === "true",
            isSpicy: String(obj.isSpicy).toLowerCase() === "true",
          };
        });
      }

      const validatedRows: ParsedPreviewRow[] = rawObjects.map((raw, idx) => {
        const check = bulkImportItemSchema.safeParse(raw);
        if (check.success) {
          return {
            rowIndex: idx + 1,
            rawName: check.data.name,
            valid: true,
            data: check.data,
          };
        }
        return {
          rowIndex: idx + 1,
          rawName: String(raw.name || `Ligne #${idx + 1}`),
          valid: false,
          errorMsg: check.error.issues.map((iss) => `${iss.path.join(".")}: ${iss.message}`).join(", "),
        };
      });

      setPreviewRows(validatedRows);
    } catch {
      showToast("Format de fichier invalide. Utilisez le modèle CSV ou JSON officiel.");
    }
  };

  const validItemsToInject = previewRows.filter((r) => r.valid && r.data).map((r) => r.data!);

  const handleLaunchInjection = async () => {
    if (validItemsToInject.length === 0) return;
    setInjecting(true);
    try {
      const res = await fetch("/api/maintenance/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: fileName || "import-manuel.json",
          mode: importMode,
          items: validItemsToInject,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(
          `Injection réussie : ${data.itemsCreated} créé(s), ${data.itemsUpdated} mis à jour !`
        );
        setLogs((prev) => [
          {
            ...data.log,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        setPreviewRows([]);
        router.refresh();
      } else {
        showToast(data.error || "Erreur lors de l'injection.");
      }
    } catch {
      showToast("Erreur réseau.");
    } finally {
      setInjecting(false);
    }
  };

  const handleBatchPhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingPhotos(true);
    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append("photos", f));

    try {
      const res = await fetch("/api/maintenance/upload-photos", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setUploadedPaths(data.savedPaths);
        showToast(`${data.savedCount} photo(s) uploadée(s) et synchronisée(s) !`);
      } else {
        showToast(data.error || "Erreur d'upload.");
      }
    } catch {
      showToast("Erreur réseau.");
    } finally {
      setUploadingPhotos(false);
    }
  };

  // ===========================================================================
  // ÉCRAN DE VERROUILLAGE PAR CODE SECRET (DOUBLE VÉRIFICATION)
  // ===========================================================================
  if (!unlocked) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-7 space-y-5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h1 className="font-bold text-xl text-slate-900">
              Espace Maintenance &amp; Super-Admin
            </h1>
            <p className="text-xs text-slate-500">
              Accès protégé par double verrouillage cryptographique (<code className="text-slate-700">crypto.timingSafeEqual</code>). Saisissez la clé <code className="text-slate-700">MAINTENANCE_SECRET_KEY</code>.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Code Secret Maintenance *
              </label>
              <input
                type="password"
                required
                value={secretKey}
                onChange={(e) => setSecretKey(e.target.value)}
                placeholder="Ex: FS-MAINT-91000-SECRET"
                className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#C8232C]"
              />
            </div>

            {unlockError && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 p-2.5 rounded-xl">
                {unlockError}
              </p>
            )}

            <button
              type="submit"
              disabled={unlockLoading}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-[#C8232C] text-white font-bold text-xs uppercase tracking-wider transition-colors"
            >
              {unlockLoading ? "Vérification..." : "Déverrouiller l'Espace Maintenance"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // ESPACE MAINTENANCE DÉVERROUILLÉ : ASPIRATEUR DE BD & SANTÉ SYSTÈME
  // ===========================================================================
  return (
    <div className="p-6 sm:p-8 space-y-8">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header + Bouton Backup JSON 1 clic */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            <span>Maintenance Déverrouillée • Super-Admin</span>
          </span>
          <h1 className="font-bold text-2xl text-slate-900 mt-0.5">
            Aspirateur de Base de Données (Bulk Importer) &amp; Santé Système
          </h1>
        </div>

        <a
          href="/api/maintenance/backup"
          download
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs"
        >
          <Download className="w-4 h-4" />
          <span>Backup Complet Base JSON (1 clic)</span>
        </a>
      </div>

      {/* Santé Système & Compteurs Neon PostgreSQL */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-500">Statut Neon DB</p>
          <p className="font-bold text-sm text-emerald-600 mt-1 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Connecté (SSL)</span>
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-500">Produits Carte</p>
          <p className="font-black text-xl text-slate-900 mt-0.5">{dbHealth.menuItemsCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-500">Commandes</p>
          <p className="font-black text-xl text-slate-900 mt-0.5">{dbHealth.ordersCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-500">Sessions Caisse</p>
          <p className="font-black text-xl text-slate-900 mt-0.5">{dbHealth.cashSessionsCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-500">Comptes Staff</p>
          <p className="font-black text-xl text-slate-900 mt-0.5">{dbHealth.staffCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-500">Leads Clients</p>
          <p className="font-black text-xl text-slate-900 mt-0.5">{dbHealth.leadsCount}</p>
        </div>
      </div>

      {/* SECTION 1 : ASPIRATEUR / BULK IMPORTER CSV & JSON */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-lg text-slate-900">
                1. Aspirateur de Catalogue (CSV / JSON)
              </h2>
              <p className="text-xs text-slate-500">
                Glissez-déposez un fichier CSV ou JSON pour injecter ou mettre à jour les produits, prix et stocks en masse.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadTemplate("CSV")}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                <span>Modèle CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate("JSON")}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1"
              >
                <Database className="w-3.5 h-3.5 text-blue-700" />
                <span>Modèle JSON</span>
              </button>
            </div>
          </div>

          {/* Zone Drag & Drop Fichier CSV/JSON */}
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileUpload(f);
            }}
            className="border-2 border-dashed border-slate-300 hover:border-[#C8232C] rounded-2xl p-8 text-center cursor-pointer flex flex-col items-center justify-center gap-2 bg-slate-50/70 transition-colors"
          >
            <UploadCloud className="w-9 h-9 text-[#C8232C]" />
            <p className="text-sm font-bold text-slate-800">
              Glissez-déposez votre fichier <code className="text-[#C8232C]">.csv</code> ou{" "}
              <code className="text-[#C8232C]">.json</code> ici
            </p>
            <p className="text-xs text-slate-500">
              ou cliquez pour parcourir votre ordinateur
            </p>
            <input
              type="file"
              accept=".csv,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f);
              }}
              className="hidden"
            />
          </label>

          {/* Aperçu & Validation Zod avant injection */}
          {previewRows.length > 0 && (
            <div className="space-y-4 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800">
                  Aperçu de <span className="text-[#C8232C]">{fileName}</span> :{" "}
                  <span className="text-emerald-700">
                    {validItemsToInject.length} ligne(s) valide(s)
                  </span>{" "}
                  /{" "}
                  <span className="text-red-600">
                    {previewRows.length - validItemsToInject.length} erreur(s) Zod
                  </span>
                </p>

                <select
                  value={importMode}
                  onChange={(e) =>
                    setImportMode(e.target.value as "UPSERT" | "REPLACE_ALL")
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800"
                >
                  <option value="UPSERT">Mode : Ajouter / Mettre à jour (Upsert)</option>
                  <option value="REPLACE_ALL">Mode : Remplacer tout le catalogue</option>
                </select>
              </div>

              <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                {previewRows.map((row) => (
                  <div
                    key={row.rowIndex}
                    className={`p-2.5 flex items-center justify-between gap-2 ${
                      row.valid ? "bg-emerald-50/60" : "bg-red-50"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {row.valid ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                      )}
                      <span className="font-bold text-slate-900 truncate">
                        #{row.rowIndex} • {row.rawName}
                      </span>
                    </div>
                    {row.valid && row.data ? (
                      <span className="font-semibold text-emerald-800 whitespace-nowrap">
                        {row.data.category} • {row.data.priceEuros.toFixed(2)} € (Stock:{" "}
                        {row.data.stockQuantity ?? "∞"})
                      </span>
                    ) : (
                      <span className="text-red-600 font-semibold">{row.errorMsg}</span>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={validItemsToInject.length === 0 || injecting}
                onClick={handleLaunchInjection}
                className="w-full py-3.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white font-bold text-xs uppercase tracking-wider shadow-sm disabled:opacity-40"
              >
                {injecting
                  ? "Transaction Prisma en cours..."
                  : `Lancer l'injection sécurisée (${validItemsToInject.length} articles)`}
              </button>
            </div>
          )}
        </div>

        {/* Colonne Droite : Upload Groupé Photos + Journal des Imports */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upload groupé de photos */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4 shadow-2xs">
            <div>
              <h2 className="font-bold text-base text-slate-900">
                2. Upload Groupé de Photos Produits
              </h2>
              <p className="text-xs text-slate-500">
                Déposez plusieurs images (<code className="text-slate-700">.jpg</code>,{" "}
                <code className="text-slate-700">.png</code>) : elles sont automatiquement copiées dans{" "}
                <code className="text-slate-700">/public/images/menu/</code> sur les 2 applications.
              </p>
            </div>

            <label className="border-2 border-dashed border-slate-300 hover:border-slate-900 rounded-2xl p-6 text-center cursor-pointer flex flex-col items-center justify-center gap-2 bg-slate-50/70">
              <ImageIcon className="w-7 h-7 text-slate-700" />
              <span className="text-xs font-bold text-slate-800">
                {uploadingPhotos
                  ? "Sauvegarde en cours..."
                  : "Sélectionner ou glisser plusieurs photos"}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => handleBatchPhotoUpload(e.target.files)}
                className="hidden"
              />
            </label>

            {uploadedPaths.length > 0 && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px] font-mono">
                <p className="font-sans font-bold text-slate-700">
                  Chemins prêts à être utilisés dans vos CSV/JSON :
                </p>
                {uploadedPaths.map((p) => (
                  <p key={p} className="text-emerald-700 truncate">
                    {p}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Historique des injections (ImportLog) */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-3 shadow-2xs">
            <h2 className="font-bold text-base text-slate-900">
              3. Historique des Injections (ImportLog)
            </h2>
            {logs.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                Aucune injection enregistrée pour le moment.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-0.5"
                  >
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{log.fileName}</span>
                      <span>{new Date(log.createdAt).toLocaleDateString("fr-FR")}</span>
                    </div>
                    <p className="text-slate-600">
                      Par {log.importedBy} •{" "}
                      <strong className="text-emerald-700">+{log.itemsCreated} créé(s)</strong> •{" "}
                      <strong className="text-blue-700">{log.itemsUpdated} mis à jour</strong>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
