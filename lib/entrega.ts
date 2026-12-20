import "server-only";
import { GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { supabaseServerAuth } from "@/lib/supabase/serverClient";
import { supabaseMalgesto } from "@/lib/supabase/malgesto";

// Entrega del máster de Min III: bucket PRIVADO de Cloudflare R2, solo enlaces firmados que caducan.
// Todas las llaves viven en variables de entorno de Vercel (nunca en el código).
export const IMAGENES = {
  historyMezcla: "history-mezcla.png",
  historyMaster: "history-master.png",
  tbcMezcla: "tbc-mezcla.png",
  tbcMaster: "tbc-master.png",
  // Acepta los dos nombres que ha tenido el archivo (español e inglés).
  inteligibilidad: ["inteligibilidad-mezcla.png", "intelligibility-mezcla.png"],
  polaridad: "soundfield-master.png",
  loudness: "loudness-master.png",
} as const satisfies Record<string, string | readonly string[]>;

export const DESCARGAS = {
  wav: { llave: "Un Humano + Master.wav", nombre: "Un Humano + Master.wav" },
  mp3: { llave: "Un Humano + Master.mp3", nombre: "Un Humano + Master.mp3" },
} as const;
export type FormatoDescarga = keyof typeof DESCARGAS;

// Caducidad de las descargas: ENTREGA_VENCE (ISO con zona, p. ej. 2027-01-15T23:59:00-06:00).
// Sin variable, vale hasta el 27 de diciembre de 2026 a las 23:59 de CDMX.
const VENCE_DEFECTO = "2026-12-27T23:59:00-06:00";

export function vence(): Date {
  const d = new Date(process.env.ENTREGA_VENCE || VENCE_DEFECTO);
  return Number.isNaN(d.getTime()) ? new Date(VENCE_DEFECTO) : d;
}

export function vencido(): boolean {
  return Date.now() > vence().getTime();
}

export function venceTexto(): string {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", timeZone: "America/Mexico_City" }).format(vence());
}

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

// ¿Existe el archivo en el bucket? (el MP3 puede no estar subido todavía)
export async function existe(llave: string): Promise<boolean> {
  try {
    await cliente().send(new HeadObjectCommand({ Bucket: process.env.R2_BUCKET!, Key: llave }));
    return true;
  } catch {
    return false;
  }
}

// Solo los correos de ENTREGA_EMAIL (lista separada por comas) y los superadmin (para probar) pueden ver la entrega.
export async function correoAutorizado(): Promise<string | null> {
  const permitidos = (process.env.ENTREGA_EMAIL ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const supabase = await supabaseServerAuth();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email?.trim().toLowerCase();
  if (!email) return null;
  if (permitidos.includes(email)) return email;
  const { data } = await supabaseMalgesto().from("miembros_banda").select("id").eq("usuario_id", user!.id).eq("rol", "superadmin").eq("activo", true).limit(1);
  return data && data.length > 0 ? email : null;
}

// Si un archivo no está con el nombre exacto, lo busca en el bucket por nombre parecido
// (ignora mayúsculas, acentos, espacios, guiones y extensión). Devuelve la llave real o null.
const norm = (t: string) =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "");

export async function llavesDelBucket(): Promise<string[]> {
  try {
    const salida = await cliente().send(new ListObjectsV2Command({ Bucket: process.env.R2_BUCKET!, MaxKeys: 200 }));
    return (salida.Contents ?? []).map((o) => o.Key!).filter(Boolean);
  } catch {
    return [];
  }
}

export function parecida(llave: string, existentes: string[]): string | null {
  const ext = llave.split(".").pop()?.toLowerCase();
  const n = norm(llave);
  return existentes.find((k) => k.toLowerCase().endsWith(`.${ext}`) && norm(k) === n) ?? null;
}

// ¿Está el archivo? Primero HEAD; si falla (R2 puede responder distinto), confirma con el listado del bucket.
export async function hayArchivo(llave: string): Promise<boolean> {
  if (await existe(llave)) return true;
  return (await llavesDelBucket()).includes(llave);
}
