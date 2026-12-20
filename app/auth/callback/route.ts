import { NextResponse } from "next/server";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { resolverAccesoUsuario } from "@/lib/malgestoAccess";
import { obtenerMembresias, esSuperadminDeMembresias } from "@/lib/malgestoEventos";
import { esCorreoEntrega } from "@/lib/entregaAcceso";

// Intercambia el code de Google por una sesión y resuelve el acceso: ya
// miembro pasa directo, invitación pendiente se acepta, si no hay nada va a
// /sin-acceso. La lógica de matching vive en lib/malgestoAccess.ts porque
// también la usa el botón "Volver a intentar" de esa pantalla.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const supabase = await supabaseServerAuth();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  // Primero se resuelve el acceso (así una invitación pendiente se acepta aunque la persona entre por la Entrega).
  const destino = await resolverAccesoUsuario(user.id, user.email);
  // Quien está en ENTREGA_EMAIL (lista separada por comas) y no es superadmin entra directo a /entrega.
  if (esCorreoEntrega(user.email)) {
    const membresias = destino === "inicio" ? await obtenerMembresias(user.id) : [];
    if (!esSuperadminDeMembresias(membresias)) return NextResponse.redirect(`${origin}/entrega`);
  }
  return NextResponse.redirect(`${origin}/${destino}`);
}
