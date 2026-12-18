import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  getStaffSessionFromRequest,
  isManagerRole,
  verifyMaintenanceUnlockedFromRequest,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden)." },
      { status: 403 }
    );
  }

  const unlocked = await verifyMaintenanceUnlockedFromRequest(req);
  if (!unlocked) {
    return NextResponse.json(
      { error: "Espace Maintenance verrouillé." },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const files = formData.getAll("photos") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "Aucune photo reçue." }, { status: 400 });
    }

    const managerMenuDir = path.join(process.cwd(), "public", "images", "menu");
    const publicSiteMenuDir = path.join(process.cwd(), "..", "public", "images", "menu");

    fs.mkdirSync(managerMenuDir, { recursive: true });
    try {
      fs.mkdirSync(publicSiteMenuDir, { recursive: true });
    } catch {
      // ignore if parent not writable
    }

    const savedPaths: string[] = [];

    for (const file of files) {
      const safeName = file.name
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, "-")
        .replace(/-+/g, "-");
      const buffer = Buffer.from(await file.arrayBuffer());

      fs.writeFileSync(path.join(managerMenuDir, safeName), buffer);
      try {
        fs.writeFileSync(path.join(publicSiteMenuDir, safeName), buffer);
      } catch {
        // ignore
      }

      savedPaths.push(`/images/menu/${safeName}`);
    }

    return NextResponse.json({
      ok: true,
      savedCount: savedPaths.length,
      savedPaths,
    });
  } catch (err) {
    console.error("Erreur upload photos groupé :", err);
    return NextResponse.json(
      { error: "Erreur lors de la sauvegarde des images." },
      { status: 500 }
    );
  }
}
