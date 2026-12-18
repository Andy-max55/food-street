import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  const target = req.nextUrl.searchParams.get("target") || "/avis";
  const format = req.nextUrl.searchParams.get("format") || "png";
  const baseUrl =
    req.nextUrl.searchParams.get("baseUrl") ||
    process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ||
    "http://localhost:3000";

  const allowedTargets = ["/avis", "/menu", "/jeux"];
  const safeTarget = allowedTargets.includes(target) ? target : "/avis";
  const fullUrl = `${baseUrl.replace(/\/$/, "")}${safeTarget}`;

  try {
    if (format === "svg") {
      const svgString = await QRCode.toString(fullUrl, {
        type: "svg",
        width: 512,
        margin: 2,
        color: { dark: "#0F172A", light: "#FFFFFF" },
      });
      return new NextResponse(svgString, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml",
          "Content-Disposition": `attachment; filename="foodstreet-qr-${safeTarget.slice(1)}.svg"`,
        },
      });
    }

    const dataUrl = await QRCode.toDataURL(fullUrl, {
      width: 600,
      margin: 2,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });

    return NextResponse.json({
      ok: true,
      url: fullUrl,
      dataUrl,
    });
  } catch {
    return NextResponse.json(
      { error: "Impossible de générer le QR Code." },
      { status: 500 }
    );
  }
}
