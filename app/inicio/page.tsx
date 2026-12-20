import { redirect } from "next/navigation";
import { resolverAccesoUsuario } from "@/lib/malgestoAccess";
import { esCorreoEntrega } from "@/lib/entregaAcceso";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { obtenerMembresias, obtenerEventos, esSuperadminDeMembresias } from "@/lib/malgestoEventos";
import { obtenerSetlists } from "@/lib/setlistsData";
import { obtenerLugares } from "@/lib/lugaresData";
import { obtenerCumpleanosDeMisBandas, obtenerCumpleanosParaInvitado } from "@/lib/cumpleanos";
import { obtenerAusencias } from "@/lib/ausenciasData";
import { obtenerIntegrantes } from "@/lib/gestionData";
import { CalendarioShell } from "@/components/calendario/CalendarioShell";

// 1 banda -> directo al calendario de esa banda (hoy el único bloque que
// existe). Más de 1 banda -> selector (pantalla 01) + calendario mezclado —
// implementado pero sin poder probarse con datos reales todavía, Jorge solo
// tiene ODR.
export default async function InicioPage() {
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    redirect("/login");
  }

  let membresias = await obtenerMembresias(user.id);
  if (membresias.length === 0) {
    // Con sesión pero sin banda: si hay una invitación pendiente para este correo, se acepta aquí.
    if ((await resolverAccesoUsuario(user.id, user.email)) === "inicio") membresias = await obtenerMembresias(user.id);
    if (membresias.length === 0) redirect("/sin-acceso");
  }

  // Brief "Superadmin puede declarar/borrar ausencias de cualquier
  // integrante" §2: la lista de integrantes (para el selector "¿Para
  // quién?") solo se pide si hace falta -- nadie más que un superadmin
  // puede llegar a usarla.
  const superadmin = esSuperadminDeMembresias(membresias);

  const bandaIds = membresias.map((m) => m.bandaId);
  // Quien entra solo por la Entrega (y no es superadmin) ve en su Calendario únicamente los cumpleaños de Yelo y Aram:
  // ni eventos, ni ausencias, ni lugares, ni Set Lists de las bandas.
  const soloEntrega = esCorreoEntrega(user.email) && !superadmin;
  const [eventos, setlists, lugares, cumpleanos, ausencias, integrantes] = soloEntrega
    ? [[], [], [], await obtenerCumpleanosParaInvitado(membresias), [], []] as [
        Awaited<ReturnType<typeof obtenerEventos>>,
        Awaited<ReturnType<typeof obtenerSetlists>>,
        Awaited<ReturnType<typeof obtenerLugares>>,
        Awaited<ReturnType<typeof obtenerCumpleanosDeMisBandas>>,
        Awaited<ReturnType<typeof obtenerAusencias>>,
        Awaited<ReturnType<typeof obtenerIntegrantes>>,
      ]
    : await Promise.all([
        obtenerEventos(bandaIds),
        obtenerSetlists(bandaIds),
        obtenerLugares(bandaIds),
        obtenerCumpleanosDeMisBandas(bandaIds, superadmin),
        obtenerAusencias(bandaIds),
        superadmin ? obtenerIntegrantes() : Promise.resolve([]),
      ]);

  return (
    <CalendarioShell
      membresias={membresias}
      eventos={eventos}
      setlists={setlists.map((s) => ({ id: s.id, bandaId: s.bandaId, nombre: s.nombre }))}
      lugares={lugares}
      cumpleanos={cumpleanos}
      ausencias={ausencias}
      integrantes={integrantes}
      userEmail={user.email}
      esEntrega={esCorreoEntrega(user.email)}
      usuarioId={user.id}
    />
  );
}
