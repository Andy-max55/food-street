import crypto from "crypto";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // Sans O, 0, I, 1 pour éviter toute confusion en caisse

/**
 * Génère un code promo unique et cryptographiquement sûr côté serveur via crypto.randomBytes.
 * Exemple : FS-8K92M
 */
export function generatePromoCode(prefix = "FS"): string {
  const bytes = crypto.randomBytes(6);
  let chars = "";
  for (let i = 0; i < 6; i++) {
    chars += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `${prefix}-${chars}`;
}

/**
 * Génère un numéro de commande Click & Collect court et lisible en cuisine.
 * Exemple : FS-4829
 */
export function generateOrderNumber(): string {
  const randomInt = crypto.randomInt(1000, 9999);
  return `FS-${randomInt}`;
}

/**
 * Génère un jeton de désinscription RGPD cryptographique (hex 32 bytes).
 */
export function generateUnsubscribeToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

/**
 * Tirage pondéré cryptographiquement sûr côté serveur (aucune manipulation possible côté client).
 */
export interface PrizeOption {
  id: string;
  label: string;
  probability: number;
  isWinning: boolean;
}

export function drawWeightedPrizeServerSide(prizes: PrizeOption[]): PrizeOption {
  if (!prizes || prizes.length === 0) {
    return {
      id: "fallback",
      label: "Boisson 33cl Offerte",
      probability: 100,
      isWinning: true,
    };
  }

  const totalWeight = prizes.reduce((acc, item) => acc + Math.max(0, item.probability), 0);
  if (totalWeight <= 0) {
    return prizes[0];
  }

  // Nombre aléatoire haute précision via crypto.randomInt
  const scale = 10000;
  const randomThreshold = (crypto.randomInt(0, scale) / scale) * totalWeight;

  let cumulative = 0;
  for (const prize of prizes) {
    cumulative += Math.max(0, prize.probability);
    if (randomThreshold <= cumulative) {
      return prize;
    }
  }

  return prizes[prizes.length - 1];
}
