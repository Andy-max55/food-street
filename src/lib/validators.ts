import { z } from "zod";

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Email invalide").max(120),
  password: z.string().min(6, "Mot de passe requis").max(128),
});

export const leadSubscribeSchema = z.object({
  firstName: z.string().trim().min(2, "Prénom requis (min 2 caractères)").max(60),
  email: z.string().trim().toLowerCase().email("Adresse email invalide").max(120),
  phone: z
    .string()
    .trim()
    .max(25)
    .optional()
    .or(z.literal("")),
  marketingOptIn: z.boolean().default(false),
});

export const reviewFeedbackSchema = z.object({
  action: z.enum(["PRIVATE_FEEDBACK", "CLAIM_GOOGLE_REWARD"]),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
  firstName: z.string().trim().max(60).optional().or(z.literal("")),
  customerEmail: z.string().trim().toLowerCase().email("Email invalide").max(120).optional().or(z.literal("")),
  marketingOptIn: z.boolean().optional().default(false),
});

export const playMiniGameSchema = z.object({
  slug: z.enum(["wheel-of-fortune", "scratch-card", "mystery-box"]),
  firstName: z.string().trim().min(2, "Votre prénom est requis").max(60),
  email: z.string().trim().toLowerCase().email("Adresse email invalide").max(120),
  phone: z.string().trim().max(25).optional().or(z.literal("")),
  marketingOptIn: z.boolean().default(false),
});

export const selectedOptionInputSchema = z.object({
  optionItemId: z.string().trim().min(1).max(64),
  groupName: z.string().trim().max(80).optional(),
  itemName: z.string().trim().max(120).optional(),
  priceCents: z.number().int().min(0).max(50000).optional(),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Nom complet requis").max(80),
  customerPhone: z
    .string()
    .trim()
    .min(8, "Numéro de téléphone valide requis")
    .max(25),
  customerEmail: z.string().trim().toLowerCase().email("Adresse email valide requise").max(120),
  pickupTime: z.string().trim().min(2, "Créneau de retrait requis").max(60),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
  marketingOptIn: z.boolean().default(false),
  items: z
    .array(
      z.object({
        menuItemId: z.string().trim().min(1).max(64),
        quantity: z.number().int().min(1).max(30),
        selectedOptions: z.array(selectedOptionInputSchema).max(20).optional().default([]),
        itemNote: z.string().trim().max(160).optional().or(z.literal("")),
      })
    )
    .min(1, "Votre panier est vide")
    .max(30),
});

export const updatePromotionSchema = z.object({
  title: z.string().trim().min(3).max(120),
  subtitle: z.string().trim().min(3).max(180),
  description: z.string().trim().min(5).max(500),
  promoType: z.enum(["MONTHLY_RAFFLE", "INSTANT_PRIZE", "DISCOUNT"]),
  prizeLabel: z.string().trim().min(3).max(140),
  googleReviewUrl: z.string().trim().url("URL Google Avis invalide").max(400),
  isActive: z.boolean(),
});

export const prizeItemSchema = z.object({
  id: z.string().trim().min(1).max(32),
  label: z.string().trim().min(2).max(100),
  probability: z.number().min(0).max(100),
  isWinning: z.boolean(),
});

export const updateMiniGameSchema = z.object({
  slug: z.enum(["wheel-of-fortune", "scratch-card", "mystery-box"]),
  isActive: z.boolean(),
  cooldownDays: z.number().int().min(0).max(90),
  prizesJson: z.array(prizeItemSchema).min(2).max(10),
});

export const validatePromoCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Code promo trop court")
    .max(24, "Code promo trop long")
    .regex(/^[A-Z0-9-]+$/, "Format de code invalide"),
});

export const updateOrderStatusSchema = z.object({
  orderId: z.string().trim().min(1).max(64),
  status: z.enum(["PENDING", "PREPARING", "READY", "COMPLETED", "CANCELLED"]),
});

export const sendCampaignSchema = z.object({
  subject: z.string().trim().min(3, "Sujet requis").max(120),
  headline: z.string().trim().min(3, "Titre requis").max(120),
  bodyText: z.string().trim().min(10, "Message trop court").max(2000),
  promoCode: z.string().trim().max(24).optional().or(z.literal("")),
});
