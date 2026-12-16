"use client";

import { useEffect, useState } from "react";

// Marco del mapa de frecuencias: la página se sirve en /mezcla/mapa/[cancion] y avisa su altura
// para que el marco crezca con ella (sin doble barra de desplazamiento).
export function MapaFrecuencias({ cancionId }: { cancionId: string }) {
  const [alto, setAlto] = useState(1800);
  useEffect(() => {
    const oir = (ev: MessageEvent) => {
      if (ev.origin !== window.location.origin) return;
      const h = (ev.data as { mapaAltura?: unknown })?.mapaAltura;
      if (typeof h === "number" && h > 200) setAlto(Math.ceil(h));
    };
    window.addEventListener("message", oir);
    return () => window.removeEventListener("message", oir);
  }, []);
  return (
    <div className="mt-4 overflow-hidden rounded-xl" style={{ border: "1px solid oklch(0.89 0.008 85)" }}>
      <iframe title="Mapa de frecuencias" src={`/mezcla/mapa/${cancionId}`} className="block w-full" style={{ height: alto, border: 0 }} />
    </div>
  );
}
