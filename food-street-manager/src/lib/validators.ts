import { z } from "zod";

export const staffLoginSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("PASSWORD"),
    email: z.string().trim().toLowerCase().email("Email invalide").max(120),
    password: z.string().min(6, "Mot de passe requis").max(128),
  }),
  z.object({
    mode: z.literal("PIN"),
    email: z.string().trim().toLowerCase().email("Sélectionnez un compte").max(120),
    pinCode: z
      .string()
      .trim()
      .regex(/^\d{4,6}$/, "Le code PIN doit comporter 4 à 6 chiffres"),
  }),
]);

export const posSelectedOptionSchema = z.object({
  optionItemId: z.string().trim().min(1).max(64),
  groupName: z.string().trim().max(80).optional(),
  itemName: z.string().trim().max(120).optional(),
  priceCents: z.number().int().min(0).max(50000).optional(),
});

export const posCreateOrderSchema = z.object({
  customerName: z.string().trim().min(1).max(80).default("Client Comptoir"),
  source: z.enum(["POS_SUR_PLACE", "POS_A_EMPORTER"]),
  paymentMethod: z.enum(["ESPECES", "CB", "TICKET_RESTO"]),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        menuItemId: z.string().trim().min(1).max(64),
        quantity: z.number().int().min(1).max(50),
        selectedOptions: z.array(posSelectedOptionSchema).max(20).optional().default([]),
        itemNote: z.string().trim().max(160).optional().or(z.literal("")),
      })
    )
    .min(1, "Le ticket est vide")
    .max(50),
});

export const updateOrderStatusSchema = z.object({
  orderId: z.string().trim().min(1).max(64),
  status: z.enum(["PENDING", "PREPARING", "READY", "COMPLETED", "CANCELLED"]),
  paymentMethod: z.enum(["ESPECES", "CB", "TICKET_RESTO", "NON_PAYE"]).optional(),
});

export const validatePromoCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(4)
    .max(24)
    .regex(/^[A-Z0-9-]+$/, "Format de code invalide"),
});

export const openCashSessionSchema = z.object({
  openingFloatCents: z.number().int().min(0).max(500000),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export const closeCashSessionSchema = z.object({
  sessionId: z.string().trim().min(1).max(64),
  countedCashCents: z.number().int().min(0).max(10000000),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
  billetageJson: z.record(z.string(), z.number().int().min(0).max(10000)).optional(),
});

export const upsertMenuItemSchema = z.object({
  id: z.string().trim().optional(),
  name: z.string().trim().min(2, "Nom requis").max(120),
  description: z.string().trim().min(4, "Description requise").max(600),
  priceCents: z.number().int().min(50, "Prix minimum 0,50 €").max(100000),
  category: z.string().trim().min(2).max(60),
  imageUrl: z.string().trim().min(3).max(500),
  isPopular: z.boolean().default(false),
  isVegetarian: z.boolean().default(false),
  isSpicy: z.boolean().default(false),
  stockQuantity: z.number().int().min(0).max(10000).nullable(),
  lowStockAlert: z.number().int().min(0).max(500).default(5),
  isAvailable: z.boolean().default(true),
  optionGroupIds: z.array(z.string().trim().min(1).max(64)).optional(),
  ingredientIds: z.array(z.string().trim().min(1).max(64)).optional(),
});

export const upsertIngredientSchema = z.object({
  id: z.string().trim().optional(),
  name: z.string().trim().min(2, "Nom ingrédient requis").max(100),
  unit: z.enum(["kg", "pièces", "L", "portions"]).default("kg"),
  currentStock: z.number().min(0).max(100000),
  minStockAlert: z.number().min(0).max(10000).default(5),
  isEssential: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export const inventoryCountBatchSchema = z.object({
  reason: z.string().trim().max(200).optional().default("Inventaire physique"),
  counts: z
    .array(
      z.object({
        ingredientId: z.string().trim().min(1).max(64),
        countedStock: z.number().min(0).max(100000),
      })
    )
    .min(1)
    .max(200),
});

export const toggleStoreSettingSchema = z.object({
  autoDisableDishesOnStockout: z.boolean(),
});

export const createDeliverySchema = z.object({
  supplierName: z.string().trim().min(2, "Nom du fournisseur requis").max(120),
  invoiceRef: z.string().trim().max(80).optional().or(z.literal("")),
  totalCostCents: z.number().int().min(0).max(100000000).default(0),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        ingredientId: z.string().trim().min(1).max(64),
        quantityReceived: z.number().positive("Quantité positive requise").max(100000),
        unitCostCents: z.number().int().min(0).max(10000000).default(0),
      })
    )
    .min(1, "Ajoutez au moins un ingrédient reçu")
    .max(100),
});

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(80),
  email: z.string().trim().toLowerCase().email("Email invalide").max(120),
  password: z.string().min(6, "Mot de passe min. 6 caractères").max(128),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, "Code PIN de 4 à 6 chiffres requis"),
  role: z.enum(["CASHIER", "MANAGER"]),
});

export const updateStaffSchema = z.object({
  staffId: z.string().trim().min(1).max(64),
  isActive: z.boolean().optional(),
  newPinCode: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, "Code PIN de 4 à 6 chiffres")
    .optional(),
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

export const sendCampaignSchema = z.object({
  subject: z.string().trim().min(3).max(120),
  headline: z.string().trim().min(3).max(120),
  bodyText: z.string().trim().min(10).max(2000),
  promoCode: z.string().trim().max(24).optional().or(z.literal("")),
});

export const unlockMaintenanceSchema = z.object({
  secretKey: z.string().trim().min(4, "Code secret requis").max(128),
});

export const bulkImportItemSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(120),
  category: z.string().trim().min(2, "Catégorie requise").max(60),
  priceEuros: z.number().min(0.5, "Prix min 0,50 €").max(500),
  description: z.string().trim().min(3, "Description requise").max(600),
  imageUrl: z.string().trim().min(1).max(500).default("/images/menu/pizza-food-street.jpg"),
  stockQuantity: z.number().int().min(0).max(10000).nullable().default(30),
  isPopular: z.boolean().default(false),
  isVegetarian: z.boolean().default(false),
  isSpicy: z.boolean().default(false),
});

export const bulkImportPayloadSchema = z.object({
  fileName: z.string().trim().min(1).max(180),
  mode: z.enum(["UPSERT", "REPLACE_ALL"]),
  items: z.array(bulkImportItemSchema).min(1, "Aucun article valide").max(300),
});
