import type { Metadata } from "next";
import { correoAutorizado, firmar, ARCHIVOS } from "@/lib/entrega";
import { BotonGoogle } from "./BotonGoogle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Min III", robots: { index: false, follow: false } };

// Sin texto a propósito: entra, ve, descarga.
export default async function EntregaPage() {
  const email = await correoAutorizado();
  if (!email) return <BotonGoogle />;

  const [history, loudness] = await Promise.all([firmar(ARCHIVOS.history, 600), firmar(ARCHIVOS.loudness, 600)]);

  return (
    <div style={{ background: "oklch(0.22 0.045 262)" }} className="min-h-screen">
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col items-center gap-6 px-4 py-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={history} alt="" className="w-full rounded-xl" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={loudness} alt="" className="w-full rounded-xl" />
      <a
        style={{ background: "oklch(0.64 0.170 28)", color: "oklch(0.99 0.006 85)" }}
        href="/entrega/descargar"
        aria-label="Descargar"
        className="flex h-16 w-16 items-center justify-center rounded-full shadow-lg"
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
      </a>
    </main>
    </div>
  );
}
