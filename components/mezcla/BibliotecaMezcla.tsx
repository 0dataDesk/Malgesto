"use client";

import { useMemo, useState } from "react";
import type { CancionMezcla, CurvaEq, Eslabon, PistaMezcla, Valor } from "@/lib/mezclaData";
import { MapaFrecuencias } from "@/components/mezcla/MapaFrecuencias";

// Biblioteca de mezcla: ver una pista (su cadena de plugs) o varias lado a lado, o comparar un mismo plug entre pistas.
const INK = "oklch(0.24 0.044 262)";
const MUTED = "oklch(0.5 0.044 262)";
const LINEA = "oklch(0.89 0.008 85)";
const ORIGEN: Record<string, { texto: string; fondo: string }> = {
  live: { texto: "Live", fondo: "oklch(0.88 0.06 150)" },
  izotope: { texto: "iZotope", fondo: "oklch(0.88 0.06 30)" },
  arturia: { texto: "Arturia", fondo: "oklch(0.88 0.06 260)" },
  otro: { texto: "Otro", fondo: "oklch(0.9 0.01 85)" },
};

function Insignia({ origen }: { origen: string }) {
  const o = ORIGEN[origen] ?? ORIGEN.otro;
  return <span className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide" style={{ background: o.fondo, color: INK }}>{o.texto}</span>;
}

const FORMAS: Record<string, string> = {
  pa48: "M0 14 L11 14 L13 4 L36 4",
  pa12: "M0 14 C8 14 12 4 22 4 L36 4",
  ls: "M0 4 L9 4 C15 4 17 10 24 10 L36 10",
  bell: "M0 10 L8 10 C14 10 14 3 18 3 C22 3 22 10 28 10 L36 10",
  notch: "M0 6 L8 6 C14 6 14 14 18 14 C22 14 22 6 28 6 L36 6",
  hs: "M0 10 L12 10 C19 10 21 4 27 4 L36 4",
  pb12: "M0 4 C14 4 24 14 36 14",
  pb48: "M0 4 L23 4 L25 14 L36 14",
};

function formaDe(curva: string): string {
  const c = curva.toLowerCase();
  if (c.startsWith("pasa-altos")) return c.includes("12") ? "pa12" : "pa48";
  if (c.startsWith("pasa-bajos")) return c.includes("12") ? "pb12" : "pb48";
  if (c.includes("shelf de graves")) return "ls";
  if (c.includes("shelf de agudos")) return "hs";
  if (c.includes("notch")) return "notch";
  if (c.includes("campana")) return "bell";
  return "";
}

function Curva({ forma, color = INK }: { forma: string; color?: string }) {
  if (!FORMAS[forma]) return <span className="inline-block h-4 w-9" />;
  return (
    <svg width="36" height="16" viewBox="0 0 36 16" fill="none" aria-hidden="true" className="shrink-0">
      <line x1="0" y1="9" x2="36" y2="9" stroke={LINEA} strokeWidth="1" />
      <path d={FORMAS[forma]} stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const COLS = "30px 46px minmax(0,1fr) 62px 56px 40px";

function EncabezadoBandas() {
  const th = "border-l px-1.5 py-1 font-mono text-[9px] uppercase tracking-wide";
  return (
    <div className="grid border-b text-left" style={{ gridTemplateColumns: COLS, borderColor: LINEA, color: MUTED }}>
      <span className="px-1.5 py-1 font-mono text-[9px] uppercase tracking-wide">Bnd</span>
      <span className={th} style={{ borderColor: LINEA }}>Forma</span>
      <span className={th} style={{ borderColor: LINEA }}>Curva</span>
      <span className={th} style={{ borderColor: LINEA }}>Freq</span>
      <span className={th} style={{ borderColor: LINEA }}>Gain</span>
      <span className={th} style={{ borderColor: LINEA }}>Q</span>
    </div>
  );
}

function FilaBanda({ v }: { v: Valor }) {
  const on = v.activa !== false && v.curva !== "—";
  const celda = "flex items-center border-l px-1.5 py-1";
  return (
    <div className="border-b" style={{ borderColor: LINEA, opacity: on ? 1 : 0.4 }}>
      <div className="grid text-[11px]" style={{ gridTemplateColumns: COLS, color: INK }}>
        <span className="flex items-center gap-1 px-1.5 py-1 font-semibold" style={{ color: MUTED }}>
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: v.activa !== false && v.curva !== "—" ? "oklch(0.8 0.15 75)" : "oklch(0.93 0.01 85)", border: `1px solid ${LINEA}` }} />
          {v.control.replace("Banda ", "")}
        </span>
        <span className={`${celda} justify-center`} style={{ borderColor: LINEA }}><Curva forma={on ? formaDe(v.curva ?? "") : ""} /></span>
        <span className={`${celda} flex-col items-start justify-center`} style={{ borderColor: LINEA }}>
          <span className="flex items-center gap-1"><b>{on ? v.curva : "Apagada"}</b><Estado v={v} /></span>
          {on && v.nota && <span className="text-[10px] font-normal" style={{ color: MUTED }}>{v.nota}</span>}
          {on && v.auditoria && <span className="text-[10px] font-semibold" style={{ color: v.estado === "ok" ? "oklch(0.45 0.12 150)" : "oklch(0.5 0.14 60)" }}>{v.auditoria}</span>}
        </span>
        <span className={celda} style={{ borderColor: LINEA }}>{on ? v.freq : ""}</span>
        <span className={celda} style={{ borderColor: LINEA }}>{on ? v.gain : ""}</span>
        <span className={celda} style={{ borderColor: LINEA }}>{on ? v.q : ""}</span>
      </div>
    </div>
  );
}

function LeyendaCurvas({ plug }: { plug: Eslabon["plug"] }) {
  const curvas = (plug.controles?.find((c) => c.control === "Curvas")?.opciones ?? []) as CurvaEq[];
  if (curvas.length === 0) return null;
  return (
    <details className="mt-2 text-[11px]">
      <summary className="cursor-pointer font-bold" style={{ color: MUTED }}>Curvas del EQ (de arriba a abajo en el menú)</summary>
      <div className="mt-1 space-y-1">
        {curvas.map((c) => (
          <div key={c.live} className="flex items-center gap-2">
            <Curva forma={c.forma} />
            <span style={{ color: INK }}><b>{c.es}</b> <span style={{ color: MUTED }}>({c.live})</span> · {c.que}</span>
          </div>
        ))}
      </div>
    </details>
  );
}

function gruposDe(valores: Valor[]): { seccion: string; items: Valor[] }[] {
  const out: { seccion: string; items: Valor[] }[] = [];
  valores.forEach((v) => {
    const sec = v.seccion ?? "";
    let g = out.find((x) => x.seccion === sec);
    if (!g) {
      g = { seccion: sec, items: [] };
      out.push(g);
    }
    g.items.push(v);
  });
  return out;
}

function Estado({ v }: { v: Valor }) {
  if (!v.estado) return null;
  const ok = v.estado === "ok";
  return (
    <span
      title={ok ? "Auditado: bien" : "Por revisar"}
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold"
      style={{ background: ok ? "oklch(0.88 0.08 150)" : "oklch(0.88 0.12 75)", color: INK }}
    >
      {ok ? "✓" : "!"}
    </span>
  );
}

function ControlFila({ v }: { v: Valor }) {
  const encendido = /^(encendido|on)/i.test(v.valor);
  return (
    <div className="flex flex-wrap items-center gap-x-2 text-[12px]">
      <span className="w-[92px] shrink-0" style={{ color: MUTED }}>{v.control}</span>
      {v.tipo === "boton" ? (
        <span className="rounded px-2 py-0.5 text-[11px] font-bold" style={{ background: encendido ? "oklch(0.8 0.15 75)" : "oklch(0.93 0.01 85)", color: INK }}>{v.valor}</span>
      ) : v.tipo === "grupo" ? (
        <span className="flex gap-1">
          {(v.opciones ?? [v.valor]).map((o) => (
            <span key={o} className="rounded px-1.5 py-0.5 text-[11px] font-bold" style={{ background: o === v.valor ? "oklch(0.8 0.15 75)" : "oklch(0.93 0.01 85)", color: INK }}>{o}</span>
          ))}
        </span>
      ) : v.tipo === "lista" ? (
        <span className="rounded px-2 py-0.5 text-[11px] font-semibold" style={{ border: `1px solid ${LINEA}`, color: INK }}>{v.valor} ▾</span>
      ) : (
        <span className="font-semibold" style={{ color: INK }}>{v.valor}</span>
      )}
      {v.sugerido && v.sugerido !== v.valor && <span className="text-[11px]" style={{ color: "oklch(0.5 0.14 150)" }}>sugerido: {v.sugerido}</span>}
      <Estado v={v} />
      {v.nota && <span className="basis-full pl-[100px] text-[10px]" style={{ color: MUTED }}>{v.nota}</span>}
      {v.auditoria && <span className="basis-full pl-[100px] text-[10px] font-semibold" style={{ color: v.estado === "ok" ? "oklch(0.45 0.12 150)" : "oklch(0.5 0.14 60)" }}>{v.auditoria}</span>}
    </div>
  );
}

function TarjetaPlug({ e }: { e: Eslabon }) {
  return (
    <details className="group rounded-xl" style={{ background: "oklch(0.99 0.006 85)", border: `1px solid ${LINEA}`, opacity: e.activo ? 1 : 0.55 }}>
      <summary className="flex cursor-pointer list-none items-center gap-2 p-3 [&::-webkit-details-marker]:hidden">
        <span className="text-[13px] font-extrabold" style={{ color: INK }}>{e.plug.nombre}</span>
        <Insignia origen={e.plug.origen} />
        {!e.activo && <span className="text-[9px] font-bold uppercase" style={{ color: MUTED }}>apagado</span>}
        <span className="ml-auto text-[11px] transition-transform group-open:rotate-180" style={{ color: MUTED }}>▾</span>
      </summary>
      <div className="px-3 pb-3">
      {gruposDe(e.valores).map((g) => (
        <div key={g.seccion} className="mt-2">
          {g.seccion && <div className="mb-1 font-mono text-[9px] uppercase tracking-[0.14em]" style={{ color: MUTED }}>{g.seccion}</div>}
          <div className={g.items[0]?.tipo === "banda" ? "rounded-lg border" : "grid grid-cols-1 gap-x-4 gap-y-1 min-[560px]:grid-cols-2"} style={g.items[0]?.tipo === "banda" ? { borderColor: LINEA } : undefined}>
            {g.items[0]?.tipo === "banda" && <EncabezadoBandas />}
            {g.items.map((v, i) => (v.tipo === "banda" ? <FilaBanda key={i} v={v} /> : <ControlFila key={i} v={v} />))}
          </div>
        </div>
      ))}
      {e.plug.nombre === "EQ Eight" && <LeyendaCurvas plug={e.plug} />}
      {e.notas && <p className="mt-2 text-[11px] leading-snug" style={{ color: MUTED }}>{e.notas}</p>}
      </div>
    </details>
  );
}

function ColumnaPista({ p }: { p: PistaMezcla }) {
  return (
    <div className="min-w-[300px] max-w-[520px] flex-1 space-y-2">
      <div className="rounded-xl px-3 py-2" style={{ background: p.color }}>
        <div className="text-[14px] font-extrabold" style={{ color: "oklch(0.2 0.03 262)" }}>{p.nombre}</div>
        <div className="text-[10px] font-semibold" style={{ color: "oklch(0.3 0.03 262)" }}>{p.tipo !== "pista" ? p.tipo : "pista"}</div>
      </div>
      {p.notas && <p className="px-1 text-[11px] leading-snug" style={{ color: MUTED }}>{p.notas}</p>}
      {p.cadena.length === 0 && <p className="px-1 text-[12px]" style={{ color: MUTED }}>Sin plugs todavía.</p>}
      {p.cadena.map((e, i) => (
        <div key={e.id}>
          <div className="mb-1 px-1 font-mono text-[10px]" style={{ color: MUTED }}>{i + 1}</div>
          <TarjetaPlug e={e} />
        </div>
      ))}
      <div className="rounded-xl px-3 py-2 text-[12px]" style={{ background: "oklch(0.99 0.006 85)", border: `1px solid ${LINEA}` }}>
        <div className="mb-1 font-mono text-[9px] uppercase tracking-[0.14em]" style={{ color: MUTED }}>Paneo y envíos</div>
        <div className="flex gap-2"><span className="w-[92px] shrink-0" style={{ color: MUTED }}>Paneo</span><span className="font-semibold" style={{ color: INK }}>{p.paneo || "—"}</span></div>
        <div className="flex gap-2"><span className="w-[92px] shrink-0" style={{ color: MUTED }}>Envíos</span><span className="font-semibold" style={{ color: INK }}>{p.envios.length === 0 ? "—" : p.envios[0].retorno === "Ninguno" ? "Sin envíos" : p.envios.map((x) => `${x.retorno} ${x.nivel}`).join(" · ")}</span></div>
      </div>
    </div>
  );
}

export function BibliotecaMezcla({ cancion, conMapa = false }: { cancion: CancionMezcla; conMapa?: boolean }) {
  const [modo, setModo] = useState<"cadenas" | "plug" | "mapa">("cadenas");
  const primera = cancion.pistas.find((p) => p.cadena.length > 0)?.id ?? cancion.pistas[0]?.id;
  const [sel, setSel] = useState<string[]>(primera ? [primera] : []);
  const plugs = useMemo(() => {
    const m = new Map<string, string>();
    cancion.pistas.forEach((p) => p.cadena.forEach((e) => m.set(e.plug.id, e.plug.nombre)));
    return [...m.entries()].map(([id, nombre]) => ({ id, nombre }));
  }, [cancion]);
  const [plugId, setPlugId] = useState<string>(plugs.find((p) => p.nombre === "Gate")?.id ?? plugs[0]?.id ?? "");

  const alternar = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const ordenadas = [...cancion.pistas].sort((a, b) => a.orden - b.orden);
  const elegidas = ordenadas.filter((p) => sel.includes(p.id));

  const columnas = ordenadas.map((p) => ({ p, e: p.cadena.find((x) => x.plug.id === plugId) })).filter((c) => c.e);
  const controles: string[] = [];
  columnas.forEach((c) => c.e!.valores.forEach((v) => { if (!controles.includes(v.control)) controles.push(v.control); }));

  const boton = (activo: boolean) => ({ background: activo ? "oklch(0.27 0.05 262)" : "oklch(0.93 0.010 85)", color: activo ? "oklch(0.99 0.006 85)" : MUTED });

  return (
    <div className="mt-5">
      {cancion.notas && <p className="mb-3 max-w-3xl text-[12px] leading-snug" style={{ color: MUTED }}>{cancion.notas}</p>}
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => setModo("cadenas")} className="rounded-full px-3 py-1 text-[11px] font-bold" style={boton(modo === "cadenas")}>Cadenas</button>
        <button type="button" onClick={() => setModo("plug")} className="rounded-full px-3 py-1 text-[11px] font-bold" style={boton(modo === "plug")}>Comparar por plug</button>
        {conMapa && <button type="button" onClick={() => setModo("mapa")} className="rounded-full px-3 py-1 text-[11px] font-bold" style={boton(modo === "mapa")}>Mapa de frecuencias</button>}
      </div>

      {modo === "mapa" ? (
        <MapaFrecuencias cancionId={cancion.id} />
      ) : modo === "cadenas" ? (
        <>
          <p className="mt-3 text-[11px]" style={{ color: MUTED }}>Toca una o varias pistas: una sola muestra su cadena; varias se ven lado a lado.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ordenadas.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => alternar(p.id)}
                className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
                style={{ ...boton(sel.includes(p.id)), outline: sel.includes(p.id) ? "none" : `1px solid ${LINEA}` }}
              >
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                {p.nombre}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-3 overflow-x-auto pb-3">
            {elegidas.length === 0 ? <p className="text-sm" style={{ color: MUTED }}>Elige una pista.</p> : elegidas.map((p) => <ColumnaPista key={p.id} p={p} />)}
          </div>
        </>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {plugs.map((pl) => (
              <button key={pl.id} type="button" onClick={() => setPlugId(pl.id)} className="rounded-full px-3 py-1 text-[11px] font-bold" style={boton(pl.id === plugId)}>{pl.nombre}</button>
            ))}
          </div>
          {columnas.length === 0 ? (
            <p className="mt-4 text-sm" style={{ color: MUTED }}>Ninguna pista usa este plug.</p>
          ) : (
            <div className="mt-4 overflow-x-auto pb-3">
              <div className="grid gap-x-2 gap-y-1 text-[12px]" style={{ gridTemplateColumns: `150px repeat(${columnas.length}, minmax(140px, 1fr))` }}>
                <div />
                {columnas.map(({ p }) => (
                  <div key={p.id} className="rounded-lg px-2 py-1 text-[12px] font-extrabold" style={{ background: p.color, color: "oklch(0.2 0.03 262)" }}>{p.nombre}</div>
                ))}
                {controles.map((c) => (
                  <div key={c} className="contents">
                    <div className="py-1 font-semibold" style={{ color: MUTED }}>{c}</div>
                    {columnas.map(({ p, e }) => (
                      <div key={p.id} className="py-1" style={{ color: INK, borderTop: `1px solid ${LINEA}` }}>{e!.valores.find((v) => v.control === c)?.valor ?? "—"}</div>
                    ))}
                  </div>
                ))}
                <div className="py-1 font-semibold" style={{ color: MUTED }}>Estado</div>
                {columnas.map(({ p, e }) => (
                  <div key={p.id} className="py-1 text-[11px]" style={{ color: MUTED, borderTop: `1px solid ${LINEA}` }}>{e!.activo ? "Encendido" : "Apagado"}</div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
