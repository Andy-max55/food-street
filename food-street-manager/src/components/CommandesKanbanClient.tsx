"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, CheckCircle2, ChefHat, ArrowRight, RefreshCw } from "lucide-react";
import { formatEuros } from "@/lib/prisma";

export interface KanbanSelectedOption {
  optionItemId: string;
  groupName: string;
  itemName: string;
  priceCents: number;
}

export interface KanbanOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  pickupTime: string;
  notes: string | null;
  totalCents: number;
  status: "PENDING" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED";
  source: "POS_SUR_PLACE" | "POS_A_EMPORTER" | "CLICK_AND_COLLECT";
  paymentMethod: "ESPECES" | "CB" | "TICKET_RESTO" | "NON_PAYE";
  createdAt: string;
  items: {
    id: string;
    name: string;
    quantity: number;
    priceCents: number;
    selectedOptions?: KanbanSelectedOption[];
    itemNote?: string | null;
  }[];
}

export function CommandesKanbanClient({ initialOrders }: { initialOrders: KanbanOrder[] }) {
  const router = useRouter();
  const [orders, setOrders] = useState<KanbanOrder[]>(initialOrders);

  const handleMoveStatus = async (
    orderId: string,
    nextStatus: KanbanOrder["status"],
    paymentMethod?: KanbanOrder["paymentMethod"]
  ) => {
    const res = await fetch("/api/pos/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status: nextStatus, paymentMethod }),
    });
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: nextStatus, ...(paymentMethod ? { paymentMethod } : {}) }
            : o
        )
      );
      router.refresh();
    }
  };

  const pendingCol = orders.filter((o) => o.status === "PENDING");
  const preparingCol = orders.filter((o) => o.status === "PREPARING");
  const readyCol = orders
    .filter((o) => o.status === "READY" || o.status === "COMPLETED")
    .slice(0, 15);

  const renderBadgeSource = (source: KanbanOrder["source"]) => {
    if (source === "CLICK_AND_COLLECT") {
      return (
        <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 text-[10px] font-bold">
          CLICK &amp; COLLECT WEB
        </span>
      );
    }
    if (source === "POS_SUR_PLACE") {
      return (
        <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-bold">
          CAISSE • SUR PLACE
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 text-[10px] font-bold">
        CAISSE • À EMPORTER
      </span>
    );
  };

  const renderOrderItemsList = (items: KanbanOrder["items"]) => (
    <div className="space-y-2 border-y border-slate-100 py-2.5">
      {items.map((it) => (
        <div key={it.id} className="space-y-1">
          <div className="flex justify-between text-xs font-bold text-slate-900">
            <span>
              {it.quantity}x {it.name}
            </span>
          </div>
          {it.selectedOptions && it.selectedOptions.length > 0 && (
            <div className="flex flex-wrap gap-1 pl-2">
              {it.selectedOptions.map((opt, idx) => (
                <span
                  key={`${opt.optionItemId}-${idx}`}
                  className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700"
                >
                  • {opt.itemName}
                </span>
              ))}
            </div>
          )}
          {it.itemNote && (
            <p className="text-[10px] italic text-amber-700 pl-2 font-medium">
              Instruction : {it.itemNote}
            </p>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-bold text-2xl text-slate-900">
            Suivi des Commandes (Caisse &amp; Click &amp; Collect)
          </h1>
          <p className="text-xs text-slate-500">
            Visualisez chaque plat avec ses options (Formule, Sauces, Sans ingrédient, Suppléments) pour la préparation cuisine.
          </p>
        </div>

        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Kanban 3 Colonnes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Colonne 1 : EN ATTENTE */}
        <div className="rounded-2xl bg-slate-100/80 border border-slate-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <h2 className="font-bold text-sm text-slate-900 uppercase">
                1. En attente ({pendingCol.length})
              </h2>
            </div>
          </div>

          {pendingCol.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Aucune commande en attente
            </p>
          ) : (
            pendingCol.map((order) => (
              <div
                key={order.id}
                className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-black text-base text-[#C8232C]">
                    {order.orderNumber}
                  </span>
                  {renderBadgeSource(order.source)}
                </div>

                <div className="text-xs">
                  <p className="font-bold text-slate-900">{order.customerName}</p>
                  <p className="text-slate-500">Retrait : {order.pickupTime}</p>
                </div>

                {renderOrderItemsList(order.items)}

                {order.notes && (
                  <p className="text-[11px] text-amber-700 font-semibold bg-amber-50 p-2 rounded-lg">
                    Note commande : {order.notes}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="font-bold text-sm text-slate-900">
                    {formatEuros(order.totalCents)}
                  </span>
                  <button
                    onClick={() => handleMoveStatus(order.id, "PREPARING")}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <span>Lancer en cuisine</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Colonne 2 : EN PRÉPARATION */}
        <div className="rounded-2xl bg-amber-50/60 border border-amber-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-amber-700" />
              <h2 className="font-bold text-sm text-slate-900 uppercase">
                2. En préparation ({preparingCol.length})
              </h2>
            </div>
          </div>

          {preparingCol.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Aucune commande en cuisine
            </p>
          ) : (
            preparingCol.map((order) => (
              <div
                key={order.id}
                className="p-4 rounded-2xl bg-white border border-amber-200 shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-black text-base text-slate-900">
                    {order.orderNumber}
                  </span>
                  {renderBadgeSource(order.source)}
                </div>

                <p className="text-xs font-bold text-slate-900">{order.customerName}</p>

                {renderOrderItemsList(order.items)}

                {order.notes && (
                  <p className="text-[11px] text-amber-700 font-semibold bg-amber-50 p-2 rounded-lg">
                    Note commande : {order.notes}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="font-bold text-sm text-slate-900">
                    {formatEuros(order.totalCents)}
                  </span>
                  <button
                    onClick={() => handleMoveStatus(order.id, "READY")}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <span>Prête au comptoir</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Colonne 3 : PRÊTE / SERVIE */}
        <div className="rounded-2xl bg-emerald-50/50 border border-emerald-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <h2 className="font-bold text-sm text-slate-900 uppercase">
                3. Prête / Servie ({readyCol.length})
              </h2>
            </div>
          </div>

          {readyCol.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Aucune commande terminée
            </p>
          ) : (
            readyCol.map((order) => (
              <div
                key={order.id}
                className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-sm text-emerald-700">
                    {order.orderNumber}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      order.status === "READY"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {order.status === "READY" ? "À REMETTRE" : "TERMINÉE"}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{order.customerName}</span>
                  <span className="font-bold text-slate-900">{formatEuros(order.totalCents)}</span>
                </div>

                {renderOrderItemsList(order.items)}

                {order.status === "READY" && (
                  <button
                    onClick={() =>
                      handleMoveStatus(
                        order.id,
                        "COMPLETED",
                        order.paymentMethod === "NON_PAYE" ? "CB" : undefined
                      )
                    }
                    className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                  >
                    Marquer comme remise &amp; encaissée
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
