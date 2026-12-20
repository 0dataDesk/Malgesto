import type { Metadata } from "next";
import { correoAutorizado, firmar, existe, vencido, venceTexto, IMAGENES, DESCARGAS } from "@/lib/entrega";
import { BotonGoogle } from "./BotonGoogle";
import { VistaEntrega } from "./VistaEntrega";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Un Humano + · Entrega del máster", robots: { index: false, follow: false } };

export default async function EntregaPage() {
  const email = await correoAutorizado();
  if (!email) return <BotonGoogle />;

  const entradas = await Promise.all(Object.entries(IMAGENES).map(async ([k, llave]) => [k, await firmar(llave, 900)] as const));
  const imagenes = Object.fromEntries(entradas) as Record<keyof typeof IMAGENES, string>;
  const cerrado = vencido();
  const [wav, mp3] = cerrado ? [false, false] : await Promise.all([existe(DESCARGAS.wav.llave), existe(DESCARGAS.mp3.llave)]);

  return <VistaEntrega imagenes={imagenes} wav={wav} mp3={mp3} cerrado={cerrado} vence={venceTexto()} />;
}
