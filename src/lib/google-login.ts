/**
 * Ingreso con Google directo desde nuestro dominio. Si se usa el ingreso alojado por Supabase,
 * Google le muestra a la alumna la dirección técnica del proyecto en vez de la academia.
 * https://supabase.com/docs/guides/auth/social-login/auth-google
 */
// Identificador público: viaja en la dirección de Google. No es una clave.
const CLIENT_ID = "588994288374-6qsp60llfhlqgsmnspj6oqd59fec3sb9.apps.googleusercontent.com";
const KEY = "academy-google-login";

function randomText() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

async function sha256(text: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Prepara el ingreso y devuelve la dirección de Google a la que hay que ir. */
export async function googleLoginUrl(origin: string, storage: Storage = sessionStorage) {
  const state = randomText();
  const nonce = randomText();
  storage.setItem(KEY, JSON.stringify({ state, nonce }));
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: `${origin}/auth`,
    response_type: "id_token",
    scope: "openid email profile",
    // Siempre se elige la cuenta, aunque solo haya una.
    prompt: "select_account",
    state,
    // Google recibe la huella y Supabase comprueba el valor original.
    nonce: await sha256(nonce),
  }).toString();
  return url.toString();
}

export type GoogleReturn =
  | { kind: "none" }
  | { kind: "cancelled" }
  | { kind: "invalid" }
  | { kind: "token"; token: string; nonce: string };

/** Lee la respuesta que Google deja después del # al volver a /auth. Sirve una sola vez. */
export function readGoogleReturn(hash: string, storage: Storage = sessionStorage): GoogleReturn {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const token = params.get("id_token");
  const error = params.get("error");
  if (!token && !error) return { kind: "none" };
  const saved = storage.getItem(KEY);
  storage.removeItem(KEY);
  if (error) return { kind: error === "access_denied" ? "cancelled" : "invalid" };
  try {
    const { state, nonce } = JSON.parse(saved ?? "") as { state: string; nonce: string };
    if (!state || state !== params.get("state")) return { kind: "invalid" };
    return { kind: "token", token: token!, nonce };
  } catch {
    return { kind: "invalid" };
  }
}
