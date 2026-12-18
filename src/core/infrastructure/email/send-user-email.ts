import "server-only";

/**
 * Correos a usuarios (los de "vuelve a practicar") por Resend. A diferencia
 * de send-admin-email.ts, aquí no sirve el remitente de pruebas de Resend
 * (onboarding@resend.dev solo entrega al dueño de la cuenta): hace falta un
 * dominio verificado en Resend y su remitente en REENGAGEMENT_EMAIL_FROM
 * (p. ej. "Fermança <hola@fermanca.com>"). Sin esa variable, no se manda
 * ningún correo y nadie que no tenga push se reclama en
 * claim_reengagement_pushes — así no se gasta su aviso sin enviarlo.
 */
export function isUserEmailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.REENGAGEMENT_EMAIL_FROM);
}

/** Tope de correos en 24 h: el plan gratuito de Resend admite 100 al día,
 * y hay que dejar sitio a los avisos al administrador. */
export function userEmailDailyLimit(): number {
  if (!isUserEmailEnabled()) return 0;
  const configured = Number(process.env.REENGAGEMENT_EMAIL_DAILY_LIMIT);
  return Number.isInteger(configured) && configured >= 0 ? configured : 80;
}

export async function sendUserEmail(email: {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Enlace de baja de un clic (RFC 8058): Gmail y Outlook lo muestran
   * junto al remitente. */
  unsubscribeUrl: string;
}): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.REENGAGEMENT_EMAIL_FROM,
      to: [email.to],
      subject: email.subject,
      text: email.text,
      html: email.html,
      headers: {
        "List-Unsubscribe": `<${email.unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) {
    throw new Error(`Resend respondió ${response.status}: ${await response.text()}`);
  }
}
