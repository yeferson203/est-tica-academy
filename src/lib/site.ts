export const MAIN_SITE_URL = "https://mglorenabahos.com";
export const WHATSAPP_URL = `https://wa.me/573237298148?${new URLSearchParams({
  text: "Hola, quisiera más información sobre los cursos de la academia.",
})}`;

export const SOCIAL_LINKS = [
  {
    id: "instagram",
    label: "Instagram",
    handle: "@lorenabahos.skin",
    url: "https://www.instagram.com/lorenabahos.skin/",
  },
  {
    id: "tiktok",
    label: "TikTok",
    handle: "@lorenabahos.skin",
    url: "https://www.tiktok.com/@lorenabahos.skin",
  },
] as const;
