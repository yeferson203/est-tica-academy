import { VIDEO_FRAME_SOURCES } from "./video";

/** Cabeceras de seguridad de todas las respuestas generadas por el servidor. */
export const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": [
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    `frame-src ${VIDEO_FRAME_SOURCES.join(" ")}`,
  ].join("; "),
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  // YouTube y Vimeo necesitan recibir el dominio para permitir la reproducción.
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};
