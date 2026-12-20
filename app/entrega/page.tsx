import type { Metadata } from "next";
import { correoAutorizado, firmar, SECCIONES } from "@/lib/entrega";
import { BotonGoogle } from "./BotonGoogle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Min III", robots: { index: false, follow: false } };

const ROJO = "oklch(0.64 0.170 28)";
const CLARO = "oklch(0.99 0.006 85)";

// Minimalista: imágenes de Insight con una línea que explica cada una, y el botón de descarga.
export default async function EntregaPage() {
  const email = await correoAutorizado();
  if (!email) return <BotonGoogle />;

  const secciones = await Promise.all(
    SECCIONES.map(async (s) => ({
      ...s,
      laminas: await Promise.all(s.laminas.map(async (l) => ({ ...l, url: await firmar(l.archivo, 900) }))),
    })),
  );

  return (
    <div style={{ background: "oklch(0.22 0.045 262)", color: CLARO }} className="min-h-screen">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-14 px-5 py-12">
        {secciones.map((s) => (
          <section key={s.titulo} className="flex flex-col gap-10">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] opacity-60">{s.titulo}</h2>
            {s.laminas.map((l) => (
              <figure key={l.archivo} className="flex flex-col gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.url} alt="" className="w-full rounded-xl" />
                <figcaption className="text-sm leading-relaxed opacity-75">{l.texto}</figcaption>
              </figure>
            ))}
          </section>
        ))}
        <div className="flex justify-center pb-6">
          <a
            href="/entrega/descargar"
            aria-label="Descargar"
            style={{ background: ROJO, color: CLARO }}
            className="flex h-16 w-16 items-center justify-center rounded-full shadow-lg"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M5 21h14" />
            </svg>
          </a>
        </div>
      </main>
    </div>
  );
}
