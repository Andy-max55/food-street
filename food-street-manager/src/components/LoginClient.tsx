"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, Mail, Delete, ShieldCheck } from "lucide-react";

interface StaffOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function LoginClient({ staffList }: { staffList: StaffOption[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<"PIN" | "PASSWORD">("PIN");

  const defaultCashier =
    staffList.find((s) => s.email === "caisse1@foodstreet-evry.fr") || staffList[0];

  const [selectedEmail, setSelectedEmail] = useState(
    defaultCashier?.email || "caisse1@foodstreet-evry.fr"
  );
  const [pinCode, setPinCode] = useState("");

  const [emailInput, setEmailInput] = useState("gerant@foodstreet-evry.fr");
  const [passwordInput, setPasswordInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDigitClick = (digit: string) => {
    if (pinCode.length < 6) {
      setPinCode((prev) => prev + digit);
      setError(null);
    }
  };

  const handleBackspace = () => {
    setPinCode((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload =
        mode === "PIN"
          ? { mode: "PIN", email: selectedEmail, pinCode }
          : { mode: "PASSWORD", email: emailInput, password: passwordInput };

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Échec d'authentification.");
        if (mode === "PIN") setPinCode("");
      } else {
        const role = data.staff?.role;
        router.push(role === "CASHIER" ? "/pos" : "/dashboard");
        router.refresh();
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-2xl shadow-sm p-7 sm:p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#C8232C] text-white font-black text-lg flex items-center justify-center mx-auto shadow-xs">
            FS
          </div>
          <h1 className="font-bold text-2xl text-slate-900">
            Food Street Manager &amp; POS
          </h1>
          <p className="text-xs text-slate-500">
            14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes (Port 3001)
          </p>
        </div>

        {/* Sélecteur de mode : Code PIN Caisse vs Email/Mot de passe Gérant */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => {
              setMode("PIN");
              setError(null);
            }}
            className={`py-2.5 rounded-lg text-xs font-bold transition-all ${
              mode === "PIN"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Pavé PIN Caisse
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("PASSWORD");
              setError(null);
            }}
            className={`py-2.5 rounded-lg text-xs font-bold transition-all ${
              mode === "PASSWORD"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Accès Gérant (Email)
          </button>
        </div>

        {mode === "PIN" ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Sélection de l'équipier */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Équipier / Caisse
              </label>
              <select
                value={selectedEmail}
                onChange={(e) => {
                  setSelectedEmail(e.target.value);
                  setPinCode("");
                }}
                className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#C8232C]"
              >
                {staffList.map((s) => (
                  <option key={s.id} value={s.email}>
                    {s.name} ({s.role === "CASHIER" ? "Caissier" : "Gérant"})
                  </option>
                ))}
              </select>
            </div>

            {/* Afficheur PIN */}
            <div className="p-3.5 rounded-xl bg-slate-900 text-white text-center space-y-1">
              <p className="text-[10px] uppercase tracking-widest text-slate-400">
                Code PIN (4 à 6 chiffres)
              </p>
              <div className="h-8 flex items-center justify-center gap-3 text-2xl font-mono tracking-widest">
                {pinCode.length === 0 ? (
                  <span className="text-slate-600 text-sm">• • • •</span>
                ) : (
                  Array.from({ length: pinCode.length }).map((_, i) => (
                    <span key={i} className="text-white">
                      ●
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Pavé numérique tactile */}
            <div className="grid grid-cols-3 gap-2.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigitClick(digit)}
                  className="h-14 rounded-xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 font-bold text-xl text-slate-900 transition-colors"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPinCode("")}
                className="h-14 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-500"
              >
                EFFACER
              </button>
              <button
                type="button"
                onClick={() => handleDigitClick("0")}
                className="h-14 rounded-xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 font-bold text-xl text-slate-900"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className="h-14 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-600 text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || pinCode.length < 4}
              className="w-full py-3.5 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white font-bold text-sm transition-all disabled:opacity-50"
            >
              {loading ? "Ouverture de session..." : "Déverrouiller la Caisse"}
            </button>

            <p className="text-[11px] text-slate-400 text-center">
              Démo Caissier : PIN <strong className="text-slate-600">1234</strong> • Démo Gérant : PIN <strong className="text-slate-600">0000</strong>
            </p>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Email professionnel
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#C8232C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#C8232C]"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-[#C8232C] text-white font-bold text-sm transition-colors disabled:opacity-50"
            >
              {loading ? "Vérification..." : "Connexion Gérant"}
            </button>

            <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Protection Brute-Force active (5 essais max)</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
