// Sin "server-only": también lo usa el proxy. Solo lee la variable de entorno y devuelve sí/no.
// ¿Este correo está en ENTREGA_EMAIL? (lista separada por comas). Solo devuelve un sí/no: la lista nunca sale del servidor.
export function esCorreoEntrega(email: string | null | undefined): boolean {
  if (!email) return false;
  const lista = (process.env.ENTREGA_EMAIL ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  return lista.includes(email.trim().toLowerCase());
}
