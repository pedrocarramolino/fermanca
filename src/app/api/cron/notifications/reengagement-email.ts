import { siteConfig } from "@/config/site";
import type { Locale } from "@/core/domain/user-settings";
import { serverTranslator } from "@/core/infrastructure/i18n/server-translator";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * El correo de "vuelve a practicar": el mismo mensaje que el push (asunto =
 * título), firmado por el equipo, con un botón a la app y la baja abajo.
 * HTML sencillo con estilos en línea, que es lo único que respetan todos
 * los clientes de correo.
 */
export function reengagementEmail(input: {
  locale: Locale;
  stage: number;
  username: string | null;
  title: string;
  body: string;
  unsubscribeToken: string;
}) {
  const t = serverTranslator(input.locale, "ComebackEmail");
  const appUrl = `${siteConfig.url}/?desde=email-${input.stage}`;
  const unsubscribeUrl = `${siteConfig.url}/api/email/unsubscribe?t=${input.unsubscribeToken}`;
  const unsubscribePage = `${siteConfig.url}/baja?t=${input.unsubscribeToken}`;
  const hello = input.username ? t("hello", { username: input.username }) : t("helloNoName");

  const text = [
    hello,
    "",
    input.body,
    "",
    `${t("cta")}: ${appUrl}`,
    "",
    `— ${t("signature")}`,
    "",
    t("footer", { url: unsubscribePage }),
  ].join("\n");

  const html = `<!doctype html>
<html lang="${input.locale}">
<body style="margin:0;background:#eef5f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f2a24">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef5f3;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:24px;padding:32px">
        <tr><td>
          <p style="margin:0 0 20px;font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#0f766e">Fermança</p>
          <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25">${escapeHtml(input.title)}</h1>
          <p style="margin:0 0 8px;font-size:16px;line-height:1.5">${escapeHtml(hello)}</p>
          <p style="margin:0 0 24px;font-size:16px;line-height:1.5">${escapeHtml(input.body)}</p>
          <a href="${appUrl}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:999px">${escapeHtml(t("cta"))}</a>
          <p style="margin:28px 0 0;font-size:15px;line-height:1.5;color:#3b5550">— ${escapeHtml(t("signature"))}</p>
        </td></tr>
      </table>
      <p style="max-width:480px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#5b716c">
        ${escapeHtml(t("footer", { url: "" }).replace(/:\s*$/, "."))}
        <a href="${unsubscribePage}" style="color:#0f766e">${escapeHtml(t("unsubscribe"))}</a>
      </p>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject: input.title, text, html, unsubscribeUrl };
}
