import { redirect, notFound } from "next/navigation";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { obtenerMembresias, esSuperadminDeMembresias, bloqueVisible } from "@/lib/malgestoEventos";
import { puedeVerBorradores } from "@/lib/bloques";
import { obtenerCancionCompleta, obtenerCanciones } from "@/lib/cancionesData";
import { obtenerSetlistCompleto } from "@/lib/setlistsData";
import { obtenerSeteosParaCancion } from "@/lib/dispositivosData";
import { VistaEstudio } from "@/components/canciones/VistaEstudio";

export default async function CancionPage({
  params,
  searchParams,
}: {
  params: Promise<{ cancionId: string }>;
  searchParams: Promise<{ setlist?: string }>;
}) {
  const { cancionId } = await params;
  const { setlist: setlistId } = await searchParams;
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) redirect("/login");

  const membresias = await obtenerMembresias(user.id);
  if (membresias.length === 0) redirect("/sin-acceso");

  const cancion = await obtenerCancionCompleta(cancionId);
  if (!cancion) notFound();

  const membresia = membresias.find((m) => m.bandaId === cancion.bandaId);
  if (!membresia) notFound();

  const superadmin = esSuperadminDeMembresias(membresias);
  if (!bloqueVisible(membresia, "canciones", superadmin)) notFound();

  const puedeEscribir = membresia.rol === "administrador" || membresia.rol === "superadmin";

  // Un borrador solo lo ven admins + integrantes con "Ver borradores".
  if (cancion.esBorrador && !puedeVerBorradores(membresia, superadmin)) notFound();

  // Vista de Canción única (modo Estudio) para todas las bandas. Anterior /
  // siguiente siguen el orden del Set List si se llegó desde uno (?setlist=),
  // y si no, el de la lista de canciones de la banda.
  const seteosVisible = bloqueVisible(membresia, "seteos", superadmin);

  let prevId: string | null = null;
  let nextId: string | null = null;
  let setlistValido: { id: string; nombre: string } | null = null;

  if (setlistId) {
    const setlist = await obtenerSetlistCompleto(setlistId);
    if (setlist && setlist.bandaId === cancion.bandaId) {
      const cancionItems = setlist.items.filter((it) => it.tipo === "cancion" && it.cancion);
      const indice = cancionItems.findIndex((it) => it.cancion!.id === cancionId);
      if (indice !== -1) {
        prevId = indice > 0 ? cancionItems[indice - 1].cancion!.id : null;
        nextId = indice < cancionItems.length - 1 ? cancionItems[indice + 1].cancion!.id : null;
        setlistValido = { id: setlist.id, nombre: setlist.nombre };
      }
    }
  }

  if (!setlistValido) {
    const canciones = await obtenerCanciones([cancion.bandaId]);
    const listas = canciones.filter((c) => !c.esBorrador || puedeVerBorradores(membresia, superadmin));
    const indice = listas.findIndex((c) => c.id === cancionId);
    prevId = indice > 0 ? listas[indice - 1].id : null;
    nextId = indice >= 0 && indice < listas.length - 1 ? listas[indice + 1].id : null;
  }

  const seteosContexto = seteosVisible ? await obtenerSeteosParaCancion(cancion.bandaId, cancionId) : [];

  return (
    <VistaEstudio
      cancion={cancion}
      volverHref={setlistValido ? `/set-list/${setlistValido.id}/vivo` : `/canciones?banda=${cancion.bandaId}`}
      puedeEditar={puedeEscribir}
      bandaNombre={membresia.bandaNombre}
      prevId={prevId}
      nextId={nextId}
      setlist={setlistValido}
      seteosContexto={seteosContexto}
    />
  );
}
