import { NextResponse } from "next/server";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";

export const dynamic = "force-dynamic";

// ¿Muestra el botón "Entrega" del menú? Solo para los correos de ENTREGA_EMAIL.
export async function GET() {
  const permitidos = (process.env.ENTREGA_EMAIL ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const ok = !!user?.email && permitidos.includes(user.email.trim().toLowerCase());
  return NextResponse.json({ ok }, { headers: { "Cache-Control": "no-store" } });
}
