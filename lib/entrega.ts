import "server-only";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { supabaseMalgesto } from "@/lib/supabase/malgesto";

// Entrega del máster de Min III: bucket PRIVADO de Cloudflare R2, solo enlaces firmados que caducan.
// Todas las llaves viven en variables de entorno de Vercel (nunca en el código).
export const ARCHIVOS = {
  audio: "master.wav",
  history: "history.png",
  loudness: "loudness.png",
} as const;

export const NOMBRE_DESCARGA = "Min III - Master.wav";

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
