import type { Metadata } from "next";
import { correoAutorizado, firmar, SECCIONES, NOMBRE_DESCARGA } from "@/lib/entrega";
import { BotonGoogle } from "./BotonGoogle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Min III", robots: { index: false, follow: false } };

const TINTA = "oklch(0.27 0.05 262)";
const SUAVE = "oklch(0.5 0.044 262)";
const ROJO = "oklch(0.64 0.170 28)";
const LINEA = "oklch(0.89 0.008 85)";
const SERIF = { fontFamily: "var(--font-fraunces), serif" } as const;
const MONO = { fontFamily: "var(--font-space-mono), monospace" } as const;

const ANCLAS = ["mezcla", "master", "descarga"] as const;
const ETIQUETAS = ["Mezcla", "Máster", "Descarga"];

// Una sola página editorial: mezcla → máster → descarga. Solo el audio se descarga;
// las imágenes ilustran los textos (sin arrastrar ni menú contextual).
export default async function EntregaPage() {
  const email = await correoAutorizado();
  if (!email) return <BotonGoogle />;

  const secciones = await Promise.all(
    SECCIONES.map(async (s) => ({
      ...s,
      laminas: await Promise.all(s.laminas.map(async (l) => ({ ...l, url: await firmar(l.archivo, 900) }))),
    })),
  );
  const desde = secciones.map((_, i) => secciones.slice(0, i).reduce((t, x) => t + x.laminas.length, 0));

  return (
    <div style={{ background: "oklch(0.97 0.006 85)", color: TINTA }} className="min-h-screen">
      <nav
        aria-label="Secciones"
        className="sticky top-0 z-10 flex justify-center gap-8 py-3 text-[11px] font-bold uppercase tracking-[0.22em]"
        style={{ background: "oklch(0.97 0.006 85 / 0.92)", borderBottom: `1px solid ${LINEA}`, backdropFilter: "blur(6px)", ...MONO }}
      >
        {ANCLAS.map((a, i) => (
          <a key={a} href={`#${a}`} style={{ color: SUAVE, textDecoration: "none" }}>
            {ETIQUETAS[i]}
          </a>
        ))}
      </nav>

      <main className="mx-auto w-full max-w-2xl px-6 pb-24 pt-14">
        {secciones.map((s, i) => (
          <section key={s.titulo} id={ANCLAS[i]} className="scroll-mt-16 pb-20">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em]" style={{ color: ROJO, ...MONO }}>
              {String(i + 1).padStart(2, "0")}
            </p>
            <h2 className="mt-2 text-4xl font-bold leading-tight tracking-tight" style={SERIF}>
              {s.titulo}
            </h2>
            <div className="mt-10 flex flex-col gap-14">
              {s.laminas.map((l, j) => {
                const n = desde[i] + j + 1;
                return (
                  <figure key={l.archivo} className="flex flex-col gap-4">
                    <div className="select-none overflow-hidden rounded-2xl" style={{ border: `1px solid ${LINEA}`, boxShadow: "0 18px 36px -24px rgba(20,30,60,0.45)" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={l.url} alt="" draggable={false} className="pointer-events-none block w-full" />
                    </div>
                    <figcaption className="flex gap-4 text-[15px] leading-relaxed" style={{ color: SUAVE }}>
                      <span className="pt-0.5 text-[11px] font-bold" style={{ color: ROJO, ...MONO }}>
                        {String(n).padStart(2, "0")}
                      </span>
                      <span>{l.texto}</span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </section>
        ))}

        <section id="descarga" className="scroll-mt-16 pt-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.25em]" style={{ color: ROJO, ...MONO }}>
            03
          </p>
          <h2 className="mt-2 text-4xl font-bold leading-tight tracking-tight" style={SERIF}>
            Descarga
          </h2>
          <a
            href="/entrega/descargar"
            className="mt-10 flex items-center justify-between gap-4 rounded-2xl px-6 py-5 no-underline"
            style={{ background: ROJO, color: "oklch(0.99 0.006 85)", boxShadow: "0 18px 36px -20px oklch(0.64 0.170 28 / 0.7)" }}
          >
            <span className="flex flex-col">
              <span className="text-lg font-bold" style={SERIF}>
                {NOMBRE_DESCARGA}
              </span>
              <span className="text-[11px] uppercase tracking-[0.2em] opacity-80" style={MONO}>
                WAV
              </span>
            </span>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M5 21h14" />
            </svg>
          </a>
        </section>
      </main>
    </div>
  );
}
