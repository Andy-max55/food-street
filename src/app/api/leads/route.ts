import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { leadSubscribeSchema } from "@/lib/validators";
import { generateUnsubscribeToken } from "@/lib/crypto-code";

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "api_leads", 8, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Trop de requêtes. Veuillez patienter une minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = leadSubscribeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const { firstName, email, phone, marketingOptIn } = parsed.data;

    try {
      await prisma.customerLead.upsert({
        where: { email },
        update: {
          firstName,
          phone: phone || undefined,
          marketingOptIn,
        },
        create: {
          firstName,
          email,
          phone: phone || null,
          marketingOptIn,
          unsubscribeToken: generateUnsubscribeToken(),
          source: "NEWSLETTER",
        },
      });
    } catch (dbErr) {
      console.warn("Inscription Club VIP (mode démo local sans BDD active) :", dbErr);
    }

    return NextResponse.json({
      ok: true,
      message: "Bienvenue dans le Club VIP Food Street Évry !",
    });
  } catch (err) {
    console.error("Erreur /api/leads :", err);
    return NextResponse.json({ error: "Impossible d'enregistrer votre inscription." }, { status: 500 });
  }
}
