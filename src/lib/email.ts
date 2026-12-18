import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY?.trim() || "";
const resendClient = resendApiKey ? new Resend(resendApiKey) : null;
const fromEmail = process.env.RESEND_FROM_EMAIL || "Food Street Évry <promos@foodstreet-evry.fr>";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export interface SendPromoEmailParams {
  to: string;
  firstName: string;
  promoCode: string;
  rewardLabel: string;
  expiresAt: Date;
  unsubscribeToken?: string;
}

export async function sendPromoCodeEmail(params: SendPromoEmailParams): Promise<{ simulated: boolean }> {
  const formattedDate = params.expiresAt.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const unsubUrl = params.unsubscribeToken
    ? `${siteUrl}/api/unsubscribe?token=${encodeURIComponent(params.unsubscribeToken)}`
    : `${siteUrl}`;

  const subject = `🔥 Votre code Food Street Évry : ${params.promoCode} (${params.rewardLabel})`;

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; background-color: #0E0E10; color: #FAF7F2; border-radius: 16px; overflow: hidden; border: 1px solid #27272A;">
      <div style="background: linear-gradient(135deg, #F97316, #F59E0B); padding: 28px 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: 1px; color: #0E0E10;">FOOD STREET ÉVRY</h1>
        <p style="margin: 6px 0 0; font-size: 13px; font-weight: 600; color: #18181B;">Gare de Bras de Fer – Évry-Génopole (RER D)</p>
      </div>
      <div style="padding: 32px 24px;">
        <p style="font-size: 16px; margin-top: 0;">Bonjour <strong>${escapeHtml(params.firstName)}</strong>,</p>
        <p style="font-size: 15px; line-height: 1.6; color: #D4D4D8;">
          Merci pour votre participation chez <strong>Food Street</strong> ! Voici votre code personnel à présenter en caisse lors de votre passage :
        </p>
        <div style="background-color: #18181B; border: 2px dashed #F97316; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
          <p style="margin: 0 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; color: #F59E0B;">Récompense / Participation</p>
          <p style="margin: 0 0 12px; font-size: 18px; font-weight: 700; color: #FAF7F2;">${escapeHtml(params.rewardLabel)}</p>
          <div style="display: inline-block; background-color: #F97316; color: #0E0E10; font-family: monospace; font-size: 24px; font-weight: 900; padding: 10px 22px; border-radius: 8px; letter-spacing: 2px;">
            ${escapeHtml(params.promoCode)}
          </div>
          <p style="margin: 12px 0 0; font-size: 12px; color: #A1A1AA;">Valable jusqu'au ${formattedDate}</p>
        </div>
        <p style="font-size: 13px; color: #A1A1AA; text-align: center;">
          📍 Place de la Gare de Bras de Fer, 91000 Évry-Courcouronnes
        </p>
      </div>
      <div style="background-color: #18181B; padding: 16px 24px; text-align: center; font-size: 11px; color: #71717A;">
        <p style="margin: 0;">Conformément au RGPD, vous pouvez vous désinscrire des communications marketing en 1 clic : <a href="${unsubUrl}" style="color: #F97316; text-decoration: underline;">Se désinscrire</a>.</p>
      </div>
    </div>
  `;

  if (!resendClient) {
    console.log("\n========================================================");
    console.log("📧 [SIMULATION EMAIL RESEND - MODE LOCAL]");
    console.log(`À       : ${params.to}`);
    console.log(`Sujet   : ${subject}`);
    console.log(`Code    : ${params.promoCode} (${params.rewardLabel})`);
    console.log(`Expire  : ${formattedDate}`);
    console.log(`Désinsc.: ${unsubUrl}`);
    console.log("========================================================\n");
    return { simulated: true };
  }

  try {
    await resendClient.emails.send({
      from: fromEmail,
      to: params.to,
      subject,
      html,
    });
    return { simulated: false };
  } catch (error) {
    console.error("Erreur Resend lors de l'envoi d'email :", error);
    return { simulated: true };
  }
}

export interface CampaignRecipient {
  email: string;
  firstName: string;
  unsubscribeToken: string;
}

export async function sendMarketingCampaignEmail(params: {
  subject: string;
  headline: string;
  bodyText: string;
  promoCode?: string;
  recipients: CampaignRecipient[];
}): Promise<{ sentCount: number; simulated: boolean }> {
  if (params.recipients.length === 0) {
    return { sentCount: 0, simulated: !resendClient };
  }

  if (!resendClient) {
    console.log("\n========================================================");
    console.log("📣 [SIMULATION CAMPAGNE MARKETING RESEND - MODE LOCAL]");
    console.log(`Sujet        : ${params.subject}`);
    console.log(`Titre        : ${params.headline}`);
    console.log(`Message      : ${params.bodyText}`);
    if (params.promoCode) {
      console.log(`Code Promo   : ${params.promoCode}`);
    }
    console.log(`Destinataires (${params.recipients.length} opt-in RGPD) :`);
    params.recipients.forEach((r) => {
      console.log(`  - ${r.firstName} <${r.email}> (Lien désinscription: ${siteUrl}/api/unsubscribe?token=${r.unsubscribeToken})`);
    });
    console.log("========================================================\n");
    return { sentCount: params.recipients.length, simulated: true };
  }

  let sentCount = 0;
  for (const recipient of params.recipients) {
    const unsubUrl = `${siteUrl}/api/unsubscribe?token=${encodeURIComponent(recipient.unsubscribeToken)}`;
    const html = `
      <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; background-color: #0E0E10; color: #FAF7F2; border-radius: 16px; overflow: hidden; border: 1px solid #27272A;">
        <div style="background: linear-gradient(135deg, #F97316, #F59E0B); padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: #0E0E10;">FOOD STREET ÉVRY</h1>
        </div>
        <div style="padding: 28px 24px;">
          <h2 style="margin-top: 0; color: #F97316; font-size: 22px;">${escapeHtml(params.headline)}</h2>
          <p style="font-size: 15px; color: #E4E4E7;">Bonjour <strong>${escapeHtml(recipient.firstName)}</strong>,</p>
          <p style="font-size: 15px; line-height: 1.6; color: #D4D4D8; white-space: pre-line;">${escapeHtml(params.bodyText)}</p>
          ${
            params.promoCode
              ? `<div style="background-color: #18181B; border: 2px dashed #F97316; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">
                  <p style="margin: 0 0 6px; font-size: 12px; color: #F59E0B; text-transform: uppercase;">Code avantage en caisse</p>
                  <strong style="font-size: 22px; color: #F97316; font-family: monospace; letter-spacing: 2px;">${escapeHtml(params.promoCode)}</strong>
                </div>`
              : ""
          }
          <div style="text-align: center; margin-top: 28px;">
            <a href="${siteUrl}/menu" style="background-color: #F97316; color: #0E0E10; font-weight: 800; text-decoration: none; padding: 12px 24px; border-radius: 8px; display: inline-block;">Commander en Click & Collect</a>
          </div>
        </div>
        <div style="background-color: #18181B; padding: 16px 24px; text-align: center; font-size: 11px; color: #71717A;">
          <p style="margin: 0;">Vous recevez cet email car vous êtes inscrit au Club VIP Food Street Évry. <a href="${unsubUrl}" style="color: #F97316;">Se désinscrire en 1 clic</a>.</p>
        </div>
      </div>
    `;

    try {
      await resendClient.emails.send({
        from: fromEmail,
        to: recipient.email,
        subject: params.subject,
        html,
      });
      sentCount++;
    } catch (e) {
      console.error(`Échec d'envoi à ${recipient.email}:`, e);
    }
  }

  return { sentCount, simulated: false };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
