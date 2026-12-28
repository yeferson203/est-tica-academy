import { createHash } from "node:crypto";

const HOSTS = ["iframe.mediadelivery.net", "player.mediadelivery.net"];
const VALID_SECONDS = 6 * 60 * 60;

/**
 * Firma el enlace de un video de Bunny Stream para que venza a las 6 horas; así no sirve de nada
 * compartirlo. Los enlaces de otros sitios (o sin clave configurada) se devuelven iguales.
 * https://bunny.net/docs/stream-embed-token-authentication
 */
export function signVideoUrl(
  embedUrl: string,
  key = process.env["BUNNY_STREAM_TOKEN_KEY"],
  now = Date.now(),
) {
  const url = new URL(embedUrl);
  if (!key || !HOSTS.includes(url.hostname)) return embedUrl;
  const videoId = url.pathname.split("/").filter(Boolean)[2] ?? "";
  const expires = Math.floor(now / 1000) + VALID_SECONDS;
  const token = createHash("sha256").update(`${key}${videoId}${expires}`).digest("hex");
  url.searchParams.set("token", token);
  url.searchParams.set("expires", String(expires));
  return url.toString();
}
