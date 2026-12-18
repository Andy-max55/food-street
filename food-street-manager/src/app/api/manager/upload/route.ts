import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mo

/**
 * POST /api/manager/upload
 * Route sécurisée (réservée au rôle MANAGER) pour uploader la photo d'un plat :
 * - Vérifie le type MIME (image/jpeg, image/png, image/webp)
 * - Vérifie la taille maximale (5 Mo)
 * - Génère un nom de fichier sécurisé via crypto.randomUUID()
 * - Sauvegarde dans le dossier public/images/menu/uploads (sur le Manager ET le Site Public)
 */
export async function POST(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Aucun fichier image fourni." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        {
          error:
            "Format d'image non supporté. Utilisez uniquement JPG, PNG ou WEBP.",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "L'image dépasse la taille maximale autorisée (5 Mo)." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const safeFileName = `dish-${crypto.randomUUID()}${ext}`;
    const relativePublicUrl = `/images/menu/uploads/${safeFileName}`;

    // 1. Dossier public de food-street-manager
    const managerUploadDir = path.join(
      process.cwd(),
      "public",
      "images",
      "menu",
      "uploads"
    );
    await mkdir(managerUploadDir, { recursive: true });
    await writeFile(path.join(managerUploadDir, safeFileName), buffer);

    // 2. Dossier public du Site Public parent (pour synchronisation immédiate)
    try {
      const publicSiteUploadDir = path.join(
        process.cwd(),
        "..",
        "public",
        "images",
        "menu",
        "uploads"
      );
      await mkdir(publicSiteUploadDir, { recursive: true });
      await writeFile(path.join(publicSiteUploadDir, safeFileName), buffer);
    } catch {
      // Si l'architecture de dossier diffère en déploiement, on ignore silencieusement
    }

    return NextResponse.json({
      ok: true,
      imageUrl: relativePublicUrl,
    });
  } catch (err) {
    console.error("Erreur POST /api/manager/upload :", err);
    return NextResponse.json(
      { error: "Erreur serveur lors de l'enregistrement de la photo." },
      { status: 500 }
    );
  }
}
