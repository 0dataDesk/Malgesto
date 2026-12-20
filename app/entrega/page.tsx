import type { Metadata } from "next";
import { correoAutorizado, firmar, existe, vencido, venceTexto, IMAGENES, DESCARGAS } from "@/lib/entrega";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { obtenerMembresias, esSuperadminDeMembresias, algunaBandaConBloque } from "@/lib/malgestoEventos";
import { TabBar } from "@/components/shell/TabBar";
import { BotonGoogle } from "./BotonGoogle";
import { VistaEntrega } from "./VistaEntrega";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Un Humano + · Entrega del máster", robots: { index: false, follow: false } };

export default async function EntregaPage() {
  const email = await correoAutorizado();
  if (!email) return <BotonGoogle />;

  // Cada imagen: URL firmada si existe en el bucket; si falta, se avisa con su nombre en vez de dejar un hueco vacío.
  const entradas = await Promise.all(
    Object.entries(IMAGENES).map(async ([k, llave]) => [k, { llave, url: (await existe(llave)) ? await firmar(llave, 900) : null }] as const),
  );
  const imagenes = Object.fromEntries(entradas) as Record<keyof typeof IMAGENES, { llave: string; url: string | null }>;
  const cerrado = vencido();
  const [wav, mp3] = cerrado ? [false, false] : await Promise.all([existe(DESCARGAS.wav.llave), existe(DESCARGAS.mp3.llave)]);

  // Misma barra inferior que las demás vistas de la app (quien aún no es miembro de ninguna banda solo ve Entrega).
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const membresias = user ? await obtenerMembresias(user.id).catch(() => []) : [];
  const superadmin = esSuperadminDeMembresias(membresias);

  return (
    <>
      <VistaEntrega imagenes={imagenes} wav={wav} mp3={mp3} cerrado={cerrado} vence={venceTexto()} />
      <TabBar
        activa="entrega"
        userEmail={email}
        esSuperadmin={superadmin}
        esEntrega
        mostrarCanciones={algunaBandaConBloque(membresias, "canciones", superadmin)}
        mostrarSetlist={algunaBandaConBloque(membresias, "set_list", superadmin)}
        mostrarSeteos={algunaBandaConBloque(membresias, "seteos", superadmin)}
        mostrarFinanzas={algunaBandaConBloque(membresias, "finanzas", superadmin)}
        mostrarStagePlot={algunaBandaConBloque(membresias, "stage_plot", superadmin)}
        mostrarPresskit={algunaBandaConBloque(membresias, "presskit", superadmin)}
      />
    </>
  );
}
