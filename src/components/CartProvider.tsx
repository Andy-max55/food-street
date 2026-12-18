"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface SelectedDishOption {
  optionItemId: string;
  groupName: string;
  itemName: string;
  priceCents: number;
}

export interface CartItem {
  lineKey: string;
  menuItemId: string;
  name: string;
  basePriceCents: number;
  priceCents: number; // Prix unitaire total (base + suppléments)
  imageUrl: string;
  quantity: number;
  selectedOptions?: SelectedDishOption[];
  itemNote?: string;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  addItem: (
    item: Omit<CartItem, "quantity" | "lineKey" | "basePriceCents"> & {
      basePriceCents?: number;
      lineKey?: string;
    }
  ) => void;
  removeItem: (lineKey: string) => void;
  updateQuantity: (lineKey: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalCents: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const STORAGE_KEY = "food_street_evry_cart_v2";

function buildLineKey(
  menuItemId: string,
  options?: SelectedDishOption[],
  note?: string
): string {
  const optIds = (options || [])
    .map((o) => o.optionItemId)
    .sort()
    .join(",");
  return `${menuItemId}::${optIds}::${(note || "").trim().toLowerCase()}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // ignore localStorage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const addItem: CartContextValue["addItem"] = (newItem) => {
    const computedKey =
      newItem.lineKey ||
      buildLineKey(newItem.menuItemId, newItem.selectedOptions, newItem.itemNote);

    setItems((prev) => {
      const existing = prev.find((i) => i.lineKey === computedKey);
      if (existing) {
        return prev.map((i) =>
          i.lineKey === computedKey
            ? { ...i, quantity: Math.min(30, i.quantity + 1) }
            : i
        );
      }
      return [
        ...prev,
        {
          lineKey: computedKey,
          menuItemId: newItem.menuItemId,
          name: newItem.name,
          basePriceCents: newItem.basePriceCents ?? newItem.priceCents,
          priceCents: newItem.priceCents,
          imageUrl: newItem.imageUrl,
          quantity: 1,
          selectedOptions: newItem.selectedOptions || [],
          itemNote: newItem.itemNote || "",
        },
      ];
    });
    setIsOpen(true);
  };

  const removeItem = (lineKey: string) => {
    setItems((prev) => prev.filter((i) => i.lineKey !== lineKey));
  };

  const updateQuantity = (lineKey: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(lineKey);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.lineKey === lineKey ? { ...i, quantity: Math.min(30, quantity) } : i
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        setIsOpen,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        totalCents,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside a CartProvider");
  }
  return ctx;
}
