import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { MAPAS_FRECUENCIA } from "@/lib/mezcla/mapas";

// Mapa de frecuencias de una canción de la biblioteca de Mezcla: página completa que la
// Biblioteca muestra en un marco. Solo con sesión, como el resto de /mezcla.
export async function GET(_req: Request, { params }: { params: Promise<{ cancion: string }> }) {
  const { cancion } = await params;
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Inicia sesión en Malgesto para ver el mapa.", { status: 401 });
  const html = MAPAS_FRECUENCIA[cancion];
  if (!html) return new Response("Esta canción no tiene mapa de frecuencias.", { status: 404 });
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "x-frame-options": "SAMEORIGIN" },
  });
}
