/** Únicos sitios desde los que el aula puede mostrar videos. */
export const VIDEO_FRAME_SOURCES = [
  "https://www.youtube-nocookie.com",
  "https://player.vimeo.com",
  "https://iframe.mediadelivery.net",
  "https://player.mediadelivery.net",
  "https://drive.google.com",
];

/**
 * Convierte un enlace de YouTube, Vimeo, Bunny Stream o Google Drive en su versión
 * para incrustar. Devuelve null si el enlace no es de un sitio permitido.
 */
export function toEmbedUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const id =
      host === "youtu.be"
        ? parts[0]
        : (url.searchParams.get("v") ??
          (["embed", "shorts", "live"].includes(parts[0] ?? "") ? parts[1] : undefined));
    return id && /^[\w-]{11}$/.test(id)
      ? `https://www.youtube-nocookie.com/embed/${id}?rel=0`
      : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const at = parts.findIndex((p) => /^\d+$/.test(p));
    if (at < 0) return null;
    // Los videos ocultos de Vimeo llevan una clave (vimeo.com/123/abc o ?h=abc) sin la cual no abren.
    const hash = url.searchParams.get("h") ?? parts[at + 1];
    const query = hash && /^[\da-f]+$/i.test(hash) ? `?h=${hash}` : "";
    return `https://player.vimeo.com/video/${parts[at]}${query}`;
  }
  if (host === "iframe.mediadelivery.net" || host === "player.mediadelivery.net") {
    const [kind, library, video] = parts;
    if (!["embed", "play"].includes(kind ?? "") || !/^\d+$/.test(library ?? "") || !video)
      return null;
    return `https://${host}/embed/${library}/${encodeURIComponent(video)}${url.search}`;
  }
  if (host === "drive.google.com" && parts[0] === "file" && parts[1] === "d" && parts[2])
    return `https://drive.google.com/file/d/${encodeURIComponent(parts[2])}/preview`;
  return null;
}

const BUNNY_ORIGINS = ["https://iframe.mediadelivery.net", "https://player.mediadelivery.net"];

/** Mensaje que pide un aviso al reproductor de Bunny (protocolo player.js). */
export const listenTo = (event: "ready" | "ended") =>
  JSON.stringify({
    context: "player.js",
    version: "0.0.11",
    method: "addEventListener",
    value: event,
    listener: event,
  });

/** Nombre del aviso que envía el reproductor de Bunny, o null si el mensaje no es suyo. */
export function playerEvent(origin: string, data: unknown): string | null {
  if (!BUNNY_ORIGINS.includes(origin) || typeof data !== "string") return null;
  try {
    const message = JSON.parse(data);
    return message?.context === "player.js" && typeof message.event === "string"
      ? message.event
      : null;
  } catch {
    return null;
  }
}

/** El mismo video de Bunny, pero que empiece solo. Otros sitios quedan iguales. */
export function withAutoplay(embedUrl: string): string {
  const url = new URL(embedUrl);
  if (!BUNNY_ORIGINS.includes(url.origin)) return embedUrl;
  url.searchParams.set("autoplay", "true");
  return url.toString();
}
