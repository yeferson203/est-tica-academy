export const ACADEMY_ORIGIN = "https://academia.mglorenabahos.com";
const OLD_HOSTS = ["academialorenabahos.netlify.app", "lorenabahosacademy.netlify.app"];

/**
 * Dirección nueva para quien abre un enlace viejo, o null si no hay que moverlo. Los avisos de
 * pago y las acciones de páginas ya abiertas siguen funcionando en la dirección vieja.
 */
export function newAddress(request: Request): string | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  if (!OLD_HOSTS.includes(url.hostname)) return null;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_")) return null;
  return `${ACADEMY_ORIGIN}${url.pathname}${url.search}`;
}
