import { NextResponse } from "next/server";
import { createServiceClient } from "@/core/infrastructure/supabase/service-client";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Baja de un clic (RFC 8058): Gmail, Outlook y compañía hacen un POST aquí
 * cuando se pulsa "Cancelar suscripción" junto al remitente. Sin sesión: el
 * token del enlace (email_preferences.unsubscribe_token) basta, y no sirve
 * para nada más que esto.
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  if (!UUID.test(token)) return NextResponse.json({ ok: false }, { status: 400 });
  const { error } = await createServiceClient().rpc("unsubscribe_emails", { p_token: token });
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/** Abrir el enlace en el navegador lleva a la página de baja, que pide
 * confirmarlo con un botón: los filtros antispam abren los enlaces de los
 * correos por su cuenta y no deben dar de baja a nadie. */
export function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  return NextResponse.redirect(new URL(`/baja?t=${encodeURIComponent(token)}`, request.url));
}
