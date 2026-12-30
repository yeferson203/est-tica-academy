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

/** Orden para el reproductor de Bunny (protocolo player.js). */
export const playerCommand = (method: "addEventListener" | "pause", event?: string) =>
  JSON.stringify({
    context: "player.js",
    version: "0.0.11",
    method,
    value: event,
    listener: event,
  });

type PlayerEvent = { event: string; seconds?: number; duration?: number };

/** Aviso que envía el reproductor de Bunny, o null si el mensaje no es suyo. */
export function playerEvent(origin: string, data: unknown): PlayerEvent | null {
  if (!BUNNY_ORIGINS.includes(origin) || typeof data !== "string") return null;
  try {
    const message = JSON.parse(data);
    if (message?.context !== "player.js" || typeof message.event !== "string") return null;
    const { seconds, duration } = message.value ?? {};
    return typeof seconds === "number" && typeof duration === "number"
      ? { event: message.event, seconds, duration }
      : { event: message.event };
  } catch {
    return null;
  }
}

/**
 * Segundos antes del final en los que la explicación anuncia la demostración. En Método PIEL la voz
 * ya terminó y después solo queda el cierre «Próxima lección», que no aplica si sigue la demostración.
 */
const DEMO_CUE_SECONDS: Record<string, number> = { "limpieza-facial-metodo-piel": 5.4 };

/** ¿Ya toca invitar a la demostración? Al terminar siempre; antes, solo en los cursos que la anuncian. */
export function isDemoTime(courseSlug: string, e: PlayerEvent): boolean {
  if (e.event === "ended") return true;
  const cue = DEMO_CUE_SECONDS[courseSlug];
  return (
    !!cue &&
    e.event === "timeupdate" &&
    !!e.duration &&
    e.duration > cue * 2 &&
    e.seconds! >= e.duration - cue
  );
}

/** El mismo video de Bunny, pero que empiece solo. Otros sitios quedan iguales. */
export function withAutoplay(embedUrl: string): string {
  const url = new URL(embedUrl);
  if (!BUNNY_ORIGINS.includes(url.origin)) return embedUrl;
  url.searchParams.set("autoplay", "true");
  return url.toString();
}
