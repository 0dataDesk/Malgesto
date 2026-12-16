import { MAPA_MIN_III } from "@/lib/mezcla/mapaMinIII";

// Canciones de la biblioteca de Mezcla que tienen mapa de frecuencias (id de mezcla_canciones → página HTML).
export const MAPAS_FRECUENCIA: Record<string, string> = {
  "89085eaf-9afa-49d4-9f11-ae8ceb164d60": MAPA_MIN_III,
};

export const tieneMapa = (cancionId: string) => cancionId in MAPAS_FRECUENCIA;
