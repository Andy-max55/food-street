import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim();

  if (!token || token.length < 5 || token.length > 128) {
    return new NextResponse(
      renderHtmlPage(
        "Lien invalide",
        "Ce lien de désinscription est incomplet ou invalide.",
        false
      ),
      {
        status: 400,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  }

  try {
    const lead = await prisma.customerLead.findUnique({
      where: { unsubscribeToken: token },
    });

    if (!lead) {
      return new NextResponse(
        renderHtmlPage(
          "Désinscription déjà effectuée",
          "Aucune inscription active n'est associée à ce jeton.",
          true
        ),
        {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }

    await prisma.customerLead.update({
      where: { id: lead.id },
      data: { marketingOptIn: false },
    });

    return new NextResponse(
      renderHtmlPage(
        "Vous êtes désinscrit(e)",
        `L'adresse ${escapeHtml(lead.email)} ne recevra plus d'offres promotionnelles de la part de Food Street Évry.`,
        true
      ),
      {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  } catch {
    return new NextResponse(
      renderHtmlPage(
        "Désinscription prise en compte",
        "Votre demande de retrait des listes marketing RGPD a bien été enregistrée.",
        true
      ),
      {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  }
}

function renderHtmlPage(title: string, message: string, success: boolean): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — Food Street Évry</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #0E0E10;
      color: #FAF7F2;
      font-family: system-ui, -apple-system, sans-serif;
      padding: 20px;
    }
    .card {
      max-width: 460px;
      width: 100%;
      background: #18181B;
      border: 1px solid #27272A;
      border-radius: 16px;
      padding: 32px 24px;
      text-align: center;
    }
    .badge {
      display: inline-block;
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      background: ${success ? "rgba(249, 115, 22, 0.15)" : "rgba(239, 68, 68, 0.15)"};
      color: ${success ? "#F97316" : "#EF4444"};
      margin-bottom: 16px;
    }
    h1 {
      margin: 0 0 12px;
      font-size: 24px;
    }
    p {
      color: #A1A1AA;
      line-height: 1.6;
      font-size: 15px;
      margin-bottom: 24px;
    }
    a.btn {
      display: inline-block;
      background: #F97316;
      color: #0E0E10;
      font-weight: 800;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 10px;
    }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">RGPD • Food Street Évry</span>
    <h1>${escapeHtml(title)}</h1>
    <p>${message}</p>
    <a class="btn" href="/">Retour au site Food Street</a>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
