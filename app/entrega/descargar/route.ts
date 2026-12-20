import { NextResponse } from "next/server";
import { correoAutorizado, firmar, AUDIO, NOMBRE_DESCARGA } from "@/lib/entrega";

export const dynamic = "force-dynamic";

// Enlace firmado de 2 minutos: solo se genera si la sesión es del correo autorizado.
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  if (!(await correoAutorizado())) return NextResponse.redirect(`${origin}/entrega`);
  const url = await firmar(AUDIO, 120, NOMBRE_DESCARGA);
  const res = NextResponse.redirect(url);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
