import "server-only";
import { supabaseMalgesto } from "@/lib/supabase/malgesto";

// El selector «¿Qué banda?» solo debe salir donde la banda tiene algo que ver.
// Si ninguna de las bandas tiene contenido todavía, se deja la lista como está.
const TABLA = {
  set_list: "setlists",
  presskit: "presskits",
  lirico: "lirico_ideas",
  musical: "proyectos_musicales",
  mezcla: "mezcla_artistas",
} as const;

export async function soloBandasConContenido<T extends { bandaId: string }>(vista: keyof typeof TABLA, bandas: T[]): Promise<T[]> {
  if (bandas.length < 2) return bandas;
  const { data, error } = await supabaseMalgesto().from(TABLA[vista]).select("banda_id").in("banda_id", bandas.map((b) => b.bandaId));
  if (error || !data) return bandas;
  const con = new Set(data.map((r) => (r as { banda_id: string }).banda_id));
  const filtradas = bandas.filter((b) => con.has(b.bandaId));
  return filtradas.length > 0 ? filtradas : bandas;
}
