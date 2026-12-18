import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { playMiniGameSchema } from "@/lib/validators";
import {
  drawWeightedPrizeServerSide,
  generatePromoCode,
  generateUnsubscribeToken,
  PrizeOption,
} from "@/lib/crypto-code";
import { sendPromoCodeEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  // 1. Rate Limiting strict sur /api/games/play
  const rl = checkRateLimit(req, "api_games_play", 6, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Veuillez patienter une minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = playMiniGameSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const { slug, firstName, email, phone, marketingOptIn } = parsed.data;

    // 2. Récupérer la configuration du jeu en BDD
    const gameConfig = await prisma.miniGameConfig.findUnique({
      where: { slug },
    });

    // RÈGLE STRICTE : Si le jeu est désactivé ou introuvable -> 403 Forbidden
    if (!gameConfig || !gameConfig.isActive) {
      return NextResponse.json(
        { error: "Ce mini-jeu est actuellement désactivé par le gérant." },
        { status: 403 }
      );
    }

    // 3. Vérifier le cooldown du joueur par email
    const existingLead = await prisma.customerLead.findUnique({
      where: { email },
    });

    if (existingLead?.lastPlayedAt && gameConfig.cooldownDays > 0) {
      const cooldownMs = gameConfig.cooldownDays * 24 * 60 * 60 * 1000;
      const nextAllowedDate = new Date(existingLead.lastPlayedAt.getTime() + cooldownMs);

      if (nextAllowedDate.getTime() > Date.now()) {
        const daysLeft = Math.max(
          1,
          Math.ceil((nextAllowedDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000))
        );
        return NextResponse.json(
          {
            error: `Vous avez déjà tenté votre chance récemment ! Vous pourrez rejouer dans ${daysLeft} jour(s).`,
          },
          { status: 429 }
        );
      }
    }

    // 4. Tirage 100 % côté serveur selon les probabilités de prizesJson
    const rawPrizes = Array.isArray(gameConfig.prizesJson)
      ? (gameConfig.prizesJson as unknown as PrizeOption[])
      : [];

    const drawnPrize = drawWeightedPrizeServerSide(rawPrizes);
    const prizeIndex = Math.max(
      0,
      rawPrizes.findIndex((p) => p.id === drawnPrize.id)
    );

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000); // Valable 14 jours
    let generatedCode: string | null = null;
    let unsubToken = existingLead?.unsubscribeToken || generateUnsubscribeToken();

    // 5. Transaction atomique : mise à jour du Lead (lastPlayedAt) + création du PromoCode si gagnant
    await prisma.$transaction(async (tx) => {
      const updatedLead = await tx.customerLead.upsert({
        where: { email },
        update: {
          firstName,
          phone: phone || undefined,
          lastPlayedAt: now,
          ...(marketingOptIn ? { marketingOptIn: true } : {}),
        },
        create: {
          firstName,
          email,
          phone: phone || null,
          marketingOptIn,
          unsubscribeToken: unsubToken,
          source: "MINI_GAME",
          lastPlayedAt: now,
        },
      });
      unsubToken = updatedLead.unsubscribeToken;

      if (drawnPrize.isWinning) {
        const codeCandidate = generatePromoCode("FS");
        const createdPromo = await tx.promoCode.create({
          data: {
            code: codeCandidate,
            rewardLabel: drawnPrize.label,
            customerEmail: email,
            source: "MINI_GAME",
            status: "ACTIVE",
            expiresAt,
          },
        });
        generatedCode = createdPromo.code;
      }
    });

    // 6. Si gagnant, envoyer l'email avec le code promo
    if (drawnPrize.isWinning && generatedCode) {
      await sendPromoCodeEmail({
        to: email,
        firstName,
        promoCode: generatedCode,
        rewardLabel: drawnPrize.label,
        expiresAt,
        unsubscribeToken: unsubToken,
      });
    }

    return NextResponse.json({
      ok: true,
      prize: {
        id: drawnPrize.id,
        label: drawnPrize.label,
        isWinning: drawnPrize.isWinning,
        index: prizeIndex,
      },
      promoCode: generatedCode,
      expiresAt: generatedCode ? expiresAt.toISOString() : null,
    });
  } catch (err) {
    console.error("Erreur /api/games/play :", err);
    return NextResponse.json(
      { error: "Impossible de lancer la partie pour le moment." },
      { status: 500 }
    );
  }
}
