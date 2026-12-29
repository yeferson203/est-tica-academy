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

const UPLOAD_SECONDS = 24 * 60 * 60;

function streamConfig() {
  const library = process.env["BUNNY_STREAM_LIBRARY_ID"];
  const key = process.env["BUNNY_STREAM_API_KEY"];
  if (!library || !key) {
    console.error("[Bunny] Faltan BUNNY_STREAM_LIBRARY_ID o BUNNY_STREAM_API_KEY");
    throw new Error("La subida de videos aún no está disponible. Escríbenos para ayudarte.");
  }
  return {
    library,
    key,
    base: process.env["BUNNY_STREAM_API_URL"] ?? "https://video.bunnycdn.com",
  };
}

async function streamApi(path: string, init: RequestInit = {}) {
  const { library, key, base } = streamConfig();
  const res = await fetch(`${base}/library/${library}/videos${path}`, {
    ...init,
    headers: { AccessKey: key, Accept: "application/json", "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`Bunny respondió ${res.status}`);
  return res.json();
}

export async function createStreamVideo(title: string): Promise<string> {
  const video = await streamApi("", { method: "POST", body: JSON.stringify({ title }) });
  return video.guid;
}

export async function deleteStreamVideo(videoId: string) {
  await streamApi(`/${encodeURIComponent(videoId)}`, { method: "DELETE" });
}

/** true cuando Bunny ya recibió el archivo completo (0 = vacío; 5 y 6 = falló). */
export async function streamVideoReceived(videoId: string): Promise<boolean> {
  const { status } = await streamApi(`/${encodeURIComponent(videoId)}`);
  return status > 0 && status !== 5 && status !== 6;
}

export function streamEmbedUrl(videoId: string) {
  return `https://iframe.mediadelivery.net/embed/${streamConfig().library}/${videoId}`;
}

/**
 * Permiso para que el navegador suba un solo video directo a Bunny, sin conocer la clave.
 * https://docs.bunny.net/reference/tus-resumable-uploads
 */
export function signVideoUpload(videoId: string, now = Date.now()) {
  const { library, key, base } = streamConfig();
  const expires = Math.floor(now / 1000) + UPLOAD_SECONDS;
  return {
    endpoint: `${base}/tusupload`,
    headers: {
      AuthorizationSignature: createHash("sha256")
        .update(`${library}${key}${expires}${videoId}`)
        .digest("hex"),
      AuthorizationExpire: String(expires),
      VideoId: videoId,
      LibraryId: library,
    },
  };
}
