import "server-only";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { supabaseMalgesto } from "@/lib/supabase/malgesto";

// Entrega del máster de Min III: bucket PRIVADO de Cloudflare R2, solo enlaces firmados que caducan.
// Todas las llaves viven en variables de entorno de Vercel (nunca en el código).
export const AUDIO = "Un Humano + Master.wav";

export type Lamina = { archivo: string; texto: string };
export const SECCIONES: { titulo: string; laminas: Lamina[] }[] = [
  {
    titulo: "MEZCLA, camino al máster",
    laminas: [
      { archivo: "history-mezcla.png", texto: "La mezcla se mantiene pareja cerca de −22 LUFS, con intro suave y cierre natural; dinámica viva, lista para que el máster suba nivel." },
      { archivo: "inteligibilidad-mezcla.png", texto: "Compara el canal de la voz contra la mezcla completa. El punto en verde significa que la voz sobresale lo suficiente para entenderse, incluso con ruido de fondo. Se mide en la mezcla porque en el máster ya no hay voz por separado." },
      { archivo: "tbc-mezcla.png", texto: "Las franjas son una plantilla hecha con varias canciones de Benjamín para capturar su sonido; la línea es esta mezcla: medios graves arriba y agudos abajo, cálida y densa, pedía abrirse." },
    ],
  },
  {
    titulo: "MÁSTER, resultado final",
    laminas: [
      { archivo: "history-master.png", texto: "Integrado −15.1 LUFS, en el objetivo de −15; subió unos 7 dB sin aplastar la dinámica (fuertes ~−13, tranquilas ~−17)." },
      { archivo: "loudness-master.png", texto: "Mide contra el objetivo de −15, por eso dice −0.1: equivale a −15.1 LUFS. True peak −1.5 dB. LRA 11.2: conserva la dinámica de un en vivo." },
      { archivo: "tbc-master.png", texto: "La misma plantilla de su sonido; el máster acercó las cuatro bandas a ella (medios graves +3.2→+2.3, medios agudos +1.5→+1.9, agudos −2.9→−2.1)." },
      { archivo: "soundfield-master.png", texto: "Imagen centrada y sólida, correlación cerca de +1; suena completa incluso en mono (celular, bocina)." },
    ],
  },
];

export const NOMBRE_DESCARGA = "Un Humano + Master.wav";

function cliente() {
  const cuenta = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  if (!cuenta || !accessKeyId || !secretAccessKey || !process.env.R2_BUCKET) throw new Error("Faltan variables R2 en el entorno.");
  return new S3Client({
    region: "auto",
    endpoint: `https://${cuenta}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

export async function firmar(llave: string, segundos: number, descarga?: string): Promise<string> {
  const cmd = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET!,
    Key: llave,
    ...(descarga ? { ResponseContentDisposition: `attachment; filename="${descarga}"` } : {}),
  });
  return getSignedUrl(cliente(), cmd, { expiresIn: segundos });
}

// Solo el correo de ENTREGA_EMAIL (y los superadmin, para probar) puede ver la entrega.
export async function correoAutorizado(): Promise<string | null> {
  const permitidos = (process.env.ENTREGA_EMAIL ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email?.trim().toLowerCase();
  if (!email) return null;
  if (permitidos.includes(email)) return email;
  // Giorgio (superadmin de la app) también puede entrar, para probar.
  const { data } = await supabaseMalgesto().from("miembros_banda").select("id").eq("usuario_id", user!.id).eq("rol", "superadmin").eq("activo", true).limit(1);
  return data && data.length > 0 ? email : null;
}
