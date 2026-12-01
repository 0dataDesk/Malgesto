import "server-only";
import { supabaseMalgesto } from "@/lib/supabase/malgesto";

// Biblioteca de mezcla (memoria de WaveFactory): artista > canción > pista > cadena > plug.
// Solo consulta: lo capturan las conversaciones de Cosmo (RLS sin políticas; este módulo usa service role).
export type Valor = { control: string; valor: string; nota?: string; seccion?: string; tipo?: "boton" | "lista" | "perilla" | "valor" | "banda" | "grupo"; activa?: boolean; curva?: string; freq?: string; gain?: string; q?: string; sugerido?: string; estado?: "ok" | "revisar"; auditoria?: string; opciones?: string[] };
export type CurvaEq = { live: string; es: string; forma: string; que: string };
export type PlugRef = { id: string; nombre: string; origen: string; tipo: string; controles?: { control: string; descripcion?: string; opciones?: unknown }[] };
export type Eslabon = { id: string; orden: number; activo: boolean; valores: Valor[]; notas: string; plug: PlugRef };
export type PistaMezcla = { id: string; busId: string | null; orden: number; nombre: string; tipo: string; color: string; paneo: string; envios: { retorno: string; nivel: string }[]; notas: string; cadena: Eslabon[] };
export type CancionMezcla = { id: string; nombre: string; notas: string; artistaNombre: string; pistas: PistaMezcla[] };
export type ArtistaMezcla = { id: string; nombre: string; notas: string; canciones: { id: string; nombre: string }[] };

export async function listarArtistas(bandaId: string): Promise<ArtistaMezcla[]> {
  const db = supabaseMalgesto();
  const { data: arts, error } = await db.from("mezcla_artistas").select("id, nombre, notas").eq("banda_id", bandaId).order("created_at");
  if (error) throw new Error(error.message);
  const ids = (arts ?? []).map((a) => a.id);
  if (ids.length === 0) return [];
  const { data: cans, error: e2 } = await db.from("mezcla_canciones").select("id, artista_id, nombre").in("artista_id", ids).order("created_at");
  if (e2) throw new Error(e2.message);
  return (arts ?? []).map((a) => ({ ...a, canciones: (cans ?? []).filter((c) => c.artista_id === a.id).map((c) => ({ id: c.id, nombre: c.nombre })) }));
}

export async function obtenerCancion(cancionId: string): Promise<CancionMezcla | null> {
  const db = supabaseMalgesto();
  const { data: can, error } = await db.from("mezcla_canciones").select("id, nombre, notas, artista_id").eq("id", cancionId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!can) return null;
  const { data: art } = await db.from("mezcla_artistas").select("nombre").eq("id", can.artista_id).maybeSingle();
  const { data: pistas, error: e2 } = await db.from("mezcla_pistas").select("id, bus_id, orden, nombre, tipo, color, paneo, envios, notas").eq("cancion_id", cancionId).order("orden");
  if (e2) throw new Error(e2.message);
  const pids = (pistas ?? []).map((p) => p.id);
  const { data: cad, error: e3 } = pids.length
    ? await db.from("mezcla_cadena").select("id, pista_id, orden, activo, valores, notas, plugs_catalogo(id, nombre, origen, tipo, controles)").in("pista_id", pids).order("orden")
    : { data: [], error: null };
  if (e3) throw new Error(e3.message);
  return {
    id: can.id,
    nombre: can.nombre,
    notas: can.notas,
    artistaNombre: art?.nombre ?? "",
    pistas: (pistas ?? []).map((p) => ({
      id: p.id,
      busId: p.bus_id,
      orden: p.orden,
      nombre: p.nombre,
      tipo: p.tipo,
      color: p.color,
      paneo: p.paneo,
      envios: (p.envios ?? []) as { retorno: string; nivel: string }[],
      notas: p.notas,
      cadena: (cad ?? [])
        .filter((e) => e.pista_id === p.id)
        .map((e) => {
          const pl = (Array.isArray(e.plugs_catalogo) ? e.plugs_catalogo[0] : e.plugs_catalogo) as PlugRef;
          return { id: e.id, orden: e.orden, activo: e.activo, valores: (e.valores ?? []) as Valor[], notas: e.notas, plug: pl };
        }),
    })),
  };
}
