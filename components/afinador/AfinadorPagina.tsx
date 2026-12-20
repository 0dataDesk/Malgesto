"use client";

import { useEffect, useState } from "react";
import { INSTRUMENTOS_ESTUDIO, type NombreInstrumento } from "@/lib/estudioInstrumentos";
import { Afinador } from "./Afinador";

// Vista propia del afinador (fuera de las canciones). Recuerda el instrumento y la afinación en este navegador.
const PREF = "malgesto-afinador";
const INK = "oklch(0.24 0.044 262)";
const LINE = "oklch(0.89 0.008 85)";
const CORAL = "oklch(0.64 0.170 28)";

export function AfinadorPagina() {
  const [instrumento, setInstrumento] = useState<NombreInstrumento>("guitarra");
  const [afinId, setAfinId] = useState("estandar");
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const g = JSON.parse(localStorage.getItem(PREF) ?? "null") as { instrumento?: NombreInstrumento; afinId?: string } | null;
        if (g?.instrumento && g.instrumento in INSTRUMENTOS_ESTUDIO) {
          setInstrumento(g.instrumento);
          if (INSTRUMENTOS_ESTUDIO[g.instrumento].afinaciones.some((a) => a.id === g.afinId)) setAfinId(g.afinId as string);
        }
      } catch {
        /* sin almacenamiento */
      }
      setListo(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!listo) return;
    try {
      localStorage.setItem(PREF, JSON.stringify({ instrumento, afinId }));
    } catch {
      /* sin almacenamiento */
    }
  }, [listo, instrumento, afinId]);

  const afinaciones = INSTRUMENTOS_ESTUDIO[instrumento].afinaciones;
  const boton = (activo: boolean, color: string): React.CSSProperties => ({
    border: `1px solid ${LINE}`, background: activo ? color : "white", color: activo ? "white" : INK, padding: "5px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer",
  });

  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Instrumento" className="flex">
          {(Object.keys(INSTRUMENTOS_ESTUDIO) as NombreInstrumento[]).map((k, n, todos) => (
            <button
              key={k}
              type="button"
              aria-pressed={k === instrumento}
              onClick={() => {
                setInstrumento(k);
                setAfinId(INSTRUMENTOS_ESTUDIO[k].afinaciones.some((a) => a.id === afinId) ? afinId : INSTRUMENTOS_ESTUDIO[k].afinaciones[0].id);
              }}
              style={{ ...boton(k === instrumento, INK), borderRadius: n === 0 ? "10px 0 0 10px" : n === todos.length - 1 ? "0 10px 10px 0" : 0, marginLeft: n === 0 ? 0 : -1 }}
            >
              {INSTRUMENTOS_ESTUDIO[k].etiqueta.replace(" 4", "")}
            </button>
          ))}
        </div>
        {afinaciones.length > 1 && (
          <div role="group" aria-label="Afinación" className="flex">
            {afinaciones.map((a, n) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={a.id === afinId}
                onClick={() => setAfinId(a.id)}
                style={{ ...boton(a.id === afinId, CORAL), borderRadius: n === 0 ? "10px 0 0 10px" : "0 10px 10px 0", marginLeft: n === 0 ? 0 : -1 }}
              >
                {a.etiqueta.split(" (")[0]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4">
        <Afinador instrumento={instrumento} afinacionId={afinId} />
      </div>
    </div>
  );
}
