import { redirect } from "next/navigation";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { obtenerMembresias, esSuperadminDeMembresias, algunaBandaConBloque } from "@/lib/malgestoEventos";
import { esCorreoEntrega } from "@/lib/entregaAcceso";
import { TabBar } from "@/components/shell/TabBar";
import { EspacioSuperior } from "@/components/shell/EspacioSuperior";
import { AfinadorPagina } from "@/components/afinador/AfinadorPagina";

// Afinador como vista de la app (también vive como bloque dentro de cada canción en Estudio).
export default async function AfinadorPage() {
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) redirect("/login");

  const membresias = await obtenerMembresias(user.id);
  if (membresias.length === 0) redirect("/sin-acceso");
  const superadmin = esSuperadminDeMembresias(membresias);

  return (
    <div className="min-h-screen pb-20" style={{ background: "oklch(0.965 0.007 85)" }}>
      <EspacioSuperior>
        <h2 className="mt-1 text-[30px] font-extrabold tracking-[-0.02em]" style={{ fontFamily: "var(--font-fraunces), sans-serif", color: "oklch(0.24 0.044 262)" }}>
          Afinador
        </h2>
        <div className="mt-4">
          <AfinadorPagina />
        </div>
      </EspacioSuperior>

      <TabBar
        activa="afinador"
        userEmail={user.email}
        esSuperadmin={superadmin}
        esEntrega={esCorreoEntrega(user.email)}
        mostrarCanciones={algunaBandaConBloque(membresias, "canciones", superadmin)}
        mostrarSetlist={algunaBandaConBloque(membresias, "set_list", superadmin)}
        mostrarSeteos={algunaBandaConBloque(membresias, "seteos", superadmin)}
        mostrarFinanzas={algunaBandaConBloque(membresias, "finanzas", superadmin)}
        mostrarStagePlot={algunaBandaConBloque(membresias, "stage_plot", superadmin)}
        mostrarPresskit={algunaBandaConBloque(membresias, "presskit", superadmin)}
      />
    </div>
  );
}
