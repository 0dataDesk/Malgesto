import Link from "next/link";
import { soloBandasConContenido } from "@/lib/bandasConContenido";
import { esCorreoEntrega } from "@/lib/entregaAcceso";
import { redirect } from "next/navigation";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { obtenerMembresias, esSuperadminDeMembresias, algunaBandaConBloque, membresiasConBloque } from "@/lib/malgestoEventos";
import { listarArtistas, obtenerCancion } from "@/lib/mezclaData";
import { TabBar } from "@/components/shell/TabBar";
import { EspacioSuperior } from "@/components/shell/EspacioSuperior";
import { TarjetaSeleccionarBanda } from "@/components/ui/TarjetaSeleccionarBanda";
import { BibliotecaMezcla } from "@/components/mezcla/BibliotecaMezcla";
import { tieneMapa } from "@/lib/mezcla/mapas";

// Mezcla: biblioteca de cadenas de plugs por artista, canción y pista. Solo consulta (se captura desde Cosmo).
const INK = "oklch(0.24 0.044 262)";
const MUTED = "oklch(0.5 0.044 262)";

export default async function MezclaPage({ searchParams }: { searchParams: Promise<{ banda?: string; artista?: string; cancion?: string }> }) {
  const { banda: bandaParam, artista: artistaParam, cancion: cancionParam } = await searchParams;
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) redirect("/login");

  const membresias = await obtenerMembresias(user.id);
  if (membresias.length === 0) redirect("/sin-acceso");
  const superadmin = esSuperadminDeMembresias(membresias);
  const bandasConBloque = await soloBandasConContenido("mezcla", membresiasConBloque(membresias, "canciones", superadmin));
  if (bandasConBloque.length === 0) redirect("/inicio");

  const bandaValida = bandasConBloque.some((m) => m.bandaId === bandaParam);
  const tabBar = (
    <TabBar
      activa="mezcla"
      userEmail={user.email}
          esEntrega={esCorreoEntrega(user.email)}
      esSuperadmin={superadmin}
      mostrarSetlist={algunaBandaConBloque(membresias, "set_list", superadmin)}
      mostrarSeteos={algunaBandaConBloque(membresias, "seteos", superadmin)}
      mostrarFinanzas={algunaBandaConBloque(membresias, "finanzas", superadmin)}
      mostrarStagePlot={algunaBandaConBloque(membresias, "stage_plot", superadmin)}
      mostrarPresskit={algunaBandaConBloque(membresias, "presskit", superadmin)}
    />
  );

  if (!bandaValida && bandasConBloque.length > 1) {
    return (
      <div className="min-h-screen pb-20" style={{ background: "oklch(0.965 0.007 85)" }}>
        <EspacioSuperior>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: MUTED }}>Mezcla</div>
          <h2 className="mt-1 text-[30px] font-extrabold tracking-[-0.02em]" style={{ fontFamily: "var(--font-fraunces), sans-serif", color: INK }}>¿Qué banda?</h2>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {bandasConBloque.map((m) => (
              <TarjetaSeleccionarBanda key={m.bandaId} membresia={m} href={`/mezcla?banda=${m.bandaId}`} />
            ))}
          </div>
        </EspacioSuperior>
        {tabBar}
      </div>
    );
  }

  const bandaActiva = bandaValida ? bandaParam! : bandasConBloque[0].bandaId;
  const membresiaActiva = bandasConBloque.find((m) => m.bandaId === bandaActiva)!;
  const artistas = await listarArtistas(bandaActiva);
  const artista = artistas.find((a) => a.id === artistaParam) ?? artistas[0] ?? null;
  const cancionId = artista?.canciones.some((c) => c.id === cancionParam) ? cancionParam! : artista?.canciones[0]?.id;
  const cancion = cancionId ? await obtenerCancion(cancionId) : null;
  const href = (a: string, c?: string) => `/mezcla?banda=${bandaActiva}&artista=${a}${c ? `&cancion=${c}` : ""}`;
  const chip = (activo: boolean) => ({ background: activo ? "oklch(0.27 0.05 262)" : "oklch(0.93 0.010 85)", color: activo ? "oklch(0.99 0.006 85)" : MUTED });

  return (
    <div className="min-h-screen pb-20" style={{ background: "oklch(0.965 0.007 85)" }}>
      <EspacioSuperior maxWidth="max-w-none">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: MUTED }}>· {membresiaActiva.bandaNombre}</span>
        <h2 className="mt-1 text-[30px] font-extrabold tracking-[-0.02em]" style={{ fontFamily: "var(--font-fraunces), sans-serif", color: INK }}>Mezcla</h2>
        {artistas.length === 0 ? (
          <p className="mt-6 text-sm" style={{ color: MUTED }}>Todavía no hay mezclas guardadas. Se capturan desde Cosmo.</p>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {artistas.map((a) => (
                <Link key={a.id} href={href(a.id)} className="rounded-full px-3 py-1 text-[11px] font-bold no-underline" style={chip(a.id === artista?.id)}>
                  {a.nombre}
                </Link>
              ))}
            </div>
            {artista && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {artista.canciones.map((c) => (
                  <Link key={c.id} href={href(artista.id, c.id)} className="rounded-full px-3 py-1 text-[11px] font-semibold no-underline" style={chip(c.id === cancion?.id)}>
                    {c.nombre}
                  </Link>
                ))}
              </div>
            )}
            {artista?.notas && <p className="mt-3 max-w-3xl text-[12px] leading-snug" style={{ color: MUTED }}>{artista.notas}</p>}
            {cancion ? <BibliotecaMezcla key={cancion.id} cancion={cancion} conMapa={tieneMapa(cancion.id)} /> : <p className="mt-6 text-sm" style={{ color: MUTED }}>Este artista no tiene canciones todavía.</p>}
          </>
        )}
      </EspacioSuperior>
      {tabBar}
    </div>
  );
}
