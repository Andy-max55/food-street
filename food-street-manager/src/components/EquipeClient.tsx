"use client";

import React, { useState } from "react";
import { UserPlus, Power, KeyRound, CheckCircle2, Shield } from "lucide-react";

export interface StaffMemberDTO {
  id: string;
  name: string;
  email: string;
  role: "CASHIER" | "MANAGER" | "SUPER_ADMIN";
  isActive: boolean;
  createdAt: string;
}

export function EquipeClient({ initialStaff }: { initialStaff: StaffMemberDTO[] }) {
  const [staffList, setStaffList] = useState<StaffMemberDTO[]>(initialStaff);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [role, setRole] = useState<"CASHIER" | "MANAGER">("CASHIER");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // État réinitialisation PIN
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [newPin, setNewPin] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/manager/equipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, pinCode, role }),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setStaffList((prev) => [
        { ...data.staff, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      setName("");
      setEmail("");
      setPassword("");
      setPinCode("");
      showToast(`Compte ${data.staff.name} créé avec succès !`);
    } else {
      showToast(data.error || "Erreur lors de la création.");
    }
  };

  const handleToggleActive = async (member: StaffMemberDTO) => {
    const res = await fetch("/api/manager/equipe", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staffId: member.id, isActive: !member.isActive }),
    });
    if (res.ok) {
      const data = await res.json();
      setStaffList((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, isActive: data.staff.isActive } : m))
      );
      showToast(
        `${member.name} : ${!member.isActive ? "Compte réactivé" : "Accès désactivé"}`
      );
    }
  };

  const handleResetPin = async (staffId: string) => {
    if (!/^\d{4,6}$/.test(newPin)) {
      showToast("Le code PIN doit comporter 4 à 6 chiffres.");
      return;
    }
    const res = await fetch("/api/manager/equipe", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staffId, newPinCode: newPin }),
    });
    if (res.ok) {
      setResetTargetId(null);
      setNewPin("");
      showToast("Nouveau code PIN caisse enregistré et compte déverrouillé !");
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

      <div>
        <h1 className="font-bold text-2xl text-slate-900">
          Gestion de l&apos;Équipe &amp; Codes PIN Caisse
        </h1>
        <p className="text-xs text-slate-500">
          Créez des accès Caissier (bloqués sur Caisse POS &amp; Commandes) ou Gérant (accès complet), activez/désactivez un équipier en 1 clic et réinitialisez son PIN.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Liste de l'équipe */}
        <div className="lg:col-span-7 space-y-3">
          {staffList.map((member) => (
            <div
              key={member.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 flex flex-wrap items-center justify-between gap-4 shadow-2xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">{member.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      member.role === "CASHIER"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-slate-900 text-white"
                    }`}
                  >
                    {member.role === "CASHIER" ? "CAISSIER (POS)" : "GÉRANT"}
                  </span>
                  {!member.isActive && (
                    <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 text-[10px] font-bold">
                      DÉSACTIVÉ
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">{member.email}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {resetTargetId === member.id ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={6}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                      placeholder="Nouveau PIN"
                      className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono font-bold"
                    />
                    <button
                      onClick={() => handleResetPin(member.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                    >
                      OK
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setResetTargetId(member.id);
                      setNewPin("");
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Réinitialiser PIN</span>
                  </button>
                )}

                <button
                  onClick={() => handleToggleActive(member)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                    member.isActive
                      ? "bg-emerald-100 text-emerald-800 hover:bg-red-100 hover:text-red-700"
                      : "bg-slate-200 text-slate-600 hover:bg-emerald-100 hover:text-emerald-800"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{member.isActive ? "Actif" : "Inactif"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Formulaire création */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4 shadow-2xs"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserPlus className="w-4 h-4 text-[#C8232C]" />
            <h2 className="font-bold text-base text-slate-900">
              Ajouter un Équipier / Caissier
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nom complet *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Yassine (Caisse Soir)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Email de connexion *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="caisse2@foodstreet-evry.fr"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Code PIN Caisse (4-6 chiffres) *
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                placeholder="Ex: 2580"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Rôle RBAC *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "CASHIER" | "MANAGER")}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold"
              >
                <option value="CASHIER">Caissier (POS seul)</option>
                <option value="MANAGER">Gérant (Accès total)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Mot de passe principal *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 caractères"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#C8232C] hover:bg-[#A81B23] text-white font-bold text-xs uppercase tracking-wider"
          >
            {loading ? "Création..." : "Créer le compte & Activer le PIN"}
          </button>

          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-600" />
            <span>Code PIN et mot de passe chiffrés via bcrypt (cost 12).</span>
          </p>
        </form>
      </div>
    </div>
  );
}
