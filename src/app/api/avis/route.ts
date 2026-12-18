import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { reviewFeedbackSchema } from "@/lib/validators";
import { generatePromoCode, generateUnsubscribeToken } from "@/lib/crypto-code";
import { sendPromoCodeEmail } from "@/lib/email";
import { FALLBACK_PROMOTION_CONFIG } from "@/lib/fallback-data";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "api_avis", 8, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Trop de requêtes. Veuillez patienter une minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = reviewFeedbackSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const { action, rating, comment, firstName, customerEmail, marketingOptIn } = parsed.data;

    // CAS 1 : Retour privé 1 à 3 étoiles
    if (action === "PRIVATE_FEEDBACK") {
      try {
        await prisma.reviewFeedback.create({
          data: {
            rating,
            comment: comment || null,
            customerEmail: customerEmail || null,
            routedToGoogle: false,
          },
        });
      } catch (dbErr) {
        console.warn("Retour privé enregistré (simulation locale) :", dbErr);
      }

      return NextResponse.json({
        ok: true,
        message: "Merci pour votre retour direct. Le gérant de Food Street Évry l'a bien reçu.",
      });
    }

    // CAS 2 : Validation & Inscription au tirage / récompense après avis Google (4-5 étoiles)
    if (!firstName || firstName.length < 2 || !customerEmail) {
      return NextResponse.json(
        { error: "Veuillez renseigner votre prénom et votre adresse email pour recevoir votre ticket." },
        { status: 400 }
      );
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    let promoCodeStr = generatePromoCode("FS");
    let rewardLabel = FALLBACK_PROMOTION_CONFIG.prizeLabel;
    let unsubToken = generateUnsubscribeToken();

    try {
      // Vérification anti-doublon sur les 7 derniers jours pour cet email sur REVIEW_FUNNEL
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const existingRecentCode = await prisma.promoCode.findFirst({
        where: {
          customerEmail,
          source: "REVIEW_FUNNEL",
          createdAt: { gte: sevenDaysAgo },
        },
      });

      if (existingRecentCode) {
        return NextResponse.json(
          {
            error: "Vous avez déjà participé récemment avec cette adresse email. Voici votre code actif :",
            existingCode: existingRecentCode.code,
            rewardLabel: existingRecentCode.rewardLabel,
          },
          { status: 409 }
        );
      }

      const activePromo = await prisma.promotionConfig.findFirst({
        where: { isActive: true },
      });
      if (activePromo) {
        rewardLabel = activePromo.prizeLabel;
      }

      const result = await prisma.$transaction(async (tx) => {
        await tx.reviewFeedback.create({
          data: {
            rating,
            comment: comment || "Avis 4-5 étoiles routé vers Google",
            customerEmail,
            routedToGoogle: true,
          },
        });

        const lead = await tx.customerLead.upsert({
          where: { email: customerEmail },
          update: {
            firstName,
            ...(marketingOptIn ? { marketingOptIn: true } : {}),
          },
          create: {
            firstName,
            email: customerEmail,
            marketingOptIn: Boolean(marketingOptIn),
            unsubscribeToken: unsubToken,
            source: "REVIEW_FUNNEL",
          },
        });

        const createdCode = await tx.promoCode.create({
          data: {
            code: promoCodeStr,
            rewardLabel,
            customerEmail,
            source: "REVIEW_FUNNEL",
            status: "ACTIVE",
            expiresAt,
          },
        });

        return { lead, createdCode };
      });

      promoCodeStr = result.createdCode.code;
      unsubToken = result.lead.unsubscribeToken;
    } catch (dbErr) {
      console.warn("Génération code avis en mode autonome local :", dbErr);
    }

    // Envoi de l'email de confirmation via Resend (ou log console en mode local)
    const emailRes = await sendPromoCodeEmail({
      to: customerEmail,
      firstName,
      promoCode: promoCodeStr,
      rewardLabel,
      expiresAt,
      unsubscribeToken: unsubToken,
    });

    return NextResponse.json({
      ok: true,
      code: promoCodeStr,
      rewardLabel,
      expiresAt: expiresAt.toISOString(),
      emailSimulated: emailRes.simulated,
    });
  } catch (err) {
    console.error("Erreur /api/avis :", err);
    return NextResponse.json({ error: "Erreur lors de la validation de votre participation." }, { status: 500 });
  }
}
