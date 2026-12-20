import { NextResponse } from "next/server";
import { correoAutorizado, firmar, hayArchivo, vencido, DESCARGAS, type FormatoDescarga } from "@/lib/entrega";

export const dynamic = "force-dynamic";

// Enlace firmado de 2 minutos: solo con sesión autorizada, antes de la caducidad y si el archivo existe.
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const f = searchParams.get("f") === "mp3" ? "mp3" : "wav";
  const destino = DESCARGAS[f as FormatoDescarga];
  if (!(await correoAutorizado()) || vencido() || !(await hayArchivo(destino.llave))) return NextResponse.redirect(`${origin}/entrega`);
  const res = NextResponse.redirect(await firmar(destino.llave, 120, destino.nombre));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
