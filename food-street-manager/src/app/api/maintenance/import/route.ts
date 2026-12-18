import { NextRequest, NextResponse } from "next/server";
import {
  getStaffSessionFromRequest,
  isManagerRole,
  verifyMaintenanceUnlockedFromRequest,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bulkImportPayloadSchema } from "@/lib/validators";

/**
 * POST /api/maintenance/import
 * Aspirateur / Importateur de Base de Données (Bulk Importer) :
 * - Vérifie le rôle MANAGER + le déverrouillage Maintenance
 * - Valide l'intégralité du payload via Zod
 * - Exécute l'injection dans une transaction Prisma atomique et enregistre un ImportLog
 */
export async function POST(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  const unlocked = await verifyMaintenanceUnlockedFromRequest(req);
  if (!unlocked) {
    return NextResponse.json(
      { error: "Espace Maintenance verrouillé. Saisissez d'abord le code secret." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = bulkImportPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Le fichier contient des lignes invalides selon le schéma Zod.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { fileName, mode, items } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      let itemsCreated = 0;
      let itemsUpdated = 0;

      if (mode === "REPLACE_ALL") {
        await tx.orderItem.deleteMany({});
        await tx.menuItem.deleteMany({});

        for (const item of items) {
          const priceCents = Math.round(item.priceEuros * 100);
          await tx.menuItem.create({
            data: {
              name: item.name,
              category: item.category,
              priceCents,
              description: item.description,
              imageUrl: item.imageUrl,
              stockQuantity: item.stockQuantity,
              isAvailable: item.stockQuantity === null || item.stockQuantity > 0,
              isPopular: item.isPopular,
              isVegetarian: item.isVegetarian,
              isSpicy: item.isSpicy,
            },
          });
          itemsCreated++;
        }
      } else {
        // Mode UPSERT par nom de produit
        const existingItems = await tx.menuItem.findMany();
        const existingByName = new Map(
          existingItems.map((m) => [m.name.toLowerCase().trim(), m])
        );

        for (const item of items) {
          const priceCents = Math.round(item.priceEuros * 100);
          const match = existingByName.get(item.name.toLowerCase().trim());

          if (match) {
            await tx.menuItem.update({
              where: { id: match.id },
              data: {
                category: item.category,
                priceCents,
                description: item.description,
                imageUrl: item.imageUrl,
                stockQuantity: item.stockQuantity,
                isAvailable: item.stockQuantity === null || item.stockQuantity > 0,
                isPopular: item.isPopular,
                isVegetarian: item.isVegetarian,
                isSpicy: item.isSpicy,
              },
            });
            itemsUpdated++;
          } else {
            await tx.menuItem.create({
              data: {
                name: item.name,
                category: item.category,
                priceCents,
                description: item.description,
                imageUrl: item.imageUrl,
                stockQuantity: item.stockQuantity,
                isAvailable: item.stockQuantity === null || item.stockQuantity > 0,
                isPopular: item.isPopular,
                isVegetarian: item.isVegetarian,
                isSpicy: item.isSpicy,
              },
            });
            itemsCreated++;
          }
        }
      }

      const log = await tx.importLog.create({
        data: {
          importedBy: session.email,
          fileName,
          itemsCreated,
          itemsUpdated,
        },
      });

      return { itemsCreated, itemsUpdated, log };
    });

    return NextResponse.json({
      ok: true,
      itemsCreated: result.itemsCreated,
      itemsUpdated: result.itemsUpdated,
      log: result.log,
    });
  } catch (err) {
    console.error("Erreur POST /api/maintenance/import :", err);
    return NextResponse.json(
      { error: "Erreur lors de l'injection en base de données." },
      { status: 500 }
    );
  }
}
