import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { getStaffSessionFromRequest, isManagerRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  sendCampaignSchema,
  updateMiniGameSchema,
  updatePromotionSchema,
} from "@/lib/validators";

export async function PATCH(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const targetType = body.targetType as "PROMOTION" | "MINIGAME";

    if (targetType === "PROMOTION") {
      const parsed = updatePromotionSchema.safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Données promotion invalides." },
          { status: 400 }
        );
      }

      const existing = await prisma.promotionConfig.findFirst();
      const promotion = existing
        ? await prisma.promotionConfig.update({
            where: { id: existing.id },
            data: parsed.data,
          })
        : await prisma.promotionConfig.create({ data: parsed.data });

      return NextResponse.json({ ok: true, promotion });
    }

    if (targetType === "MINIGAME") {
      const parsed = updateMiniGameSchema.safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Données mini-jeu invalides." },
          { status: 400 }
        );
      }

      const { slug, isActive, cooldownDays, prizesJson } = parsed.data;
      const game = await prisma.miniGameConfig.update({
        where: { slug },
        data: {
          isActive,
          cooldownDays,
          prizesJson,
        },
      });

      return NextResponse.json({ ok: true, game });
    }

    return NextResponse.json({ error: "Type d'action inconnu." }, { status: 400 });
  } catch (err) {
    console.error("Erreur PATCH /api/manager/marketing :", err);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getStaffSessionFromRequest(req);
  if (!session || !isManagerRole(session.role)) {
    return NextResponse.json(
      { error: "Accès interdit (403 Forbidden). Rôle MANAGER requis." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = sendCampaignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Campagne invalide." },
        { status: 400 }
      );
    }

    const { subject, headline, bodyText, promoCode } = parsed.data;
    const optInLeads = await prisma.customerLead.findMany({
      where: { marketingOptIn: true },
    });

    if (optInLeads.length === 0) {
      return NextResponse.json(
        { error: "Aucun client avec opt-in RGPD actif." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY?.trim() || "";
    const publicUrl = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL || "http://localhost:3000";

    if (!apiKey) {
      console.log("\n========================================================");
      console.log("📣 [SIMULATION CAMPAGNE MARKETING - FOOD STREET MANAGER]");
      console.log(`Sujet        : ${subject}`);
      console.log(`Titre        : ${headline}`);
      console.log(`Code Promo   : ${promoCode || "Aucun"}`);
      console.log(`Destinataires: ${optInLeads.length} clients opt-in RGPD`);
      console.log("========================================================\n");
      return NextResponse.json({
        ok: true,
        sentCount: optInLeads.length,
        simulated: true,
      });
    }

    const resend = new Resend(apiKey);
    const fromEmail = process.env.RESEND_FROM_EMAIL || "Food Street Évry <promos@foodstreet-evry.fr>";
    let sentCount = 0;

    for (const lead of optInLeads) {
      const unsubUrl = `${publicUrl}/api/unsubscribe?token=${encodeURIComponent(lead.unsubscribeToken)}`;
      try {
        await resend.emails.send({
          from: fromEmail,
          to: lead.email,
          subject,
          html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
            <h2 style="color:#C8232C;">${escapeHtml(headline)}</h2>
            <p>Bonjour <strong>${escapeHtml(lead.firstName)}</strong>,</p>
            <p style="white-space:pre-line;">${escapeHtml(bodyText)}</p>
            ${
              promoCode
                ? `<div style="padding:14px;background:#f8fafc;border:1px dashed #C8232C;border-radius:12px;text-align:center;margin:16px 0;">
                    Code avantage : <strong style="color:#C8232C;font-size:18px;">${escapeHtml(promoCode)}</strong>
                  </div>`
                : ""
            }
            <p style="font-size:11px;color:#64748b;margin-top:24px;">
              Désinscription RGPD en 1 clic : <a href="${unsubUrl}">Se désinscrire</a>
            </p>
          </div>`,
        });
        sentCount++;
      } catch (e) {
        console.error("Erreur envoi email :", e);
      }
    }

    return NextResponse.json({
      ok: true,
      sentCount,
      simulated: false,
    });
  } catch (err) {
    console.error("Erreur POST /api/manager/marketing :", err);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
