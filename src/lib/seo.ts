import { ACADEMY_ORIGIN } from "./old-address";

export const NOINDEX = { name: "robots", content: "noindex" };

/** Dirección oficial de una página: Google ignora las copias con parámetros. */
export function canonical(path: string) {
  return { rel: "canonical", href: `${ACADEMY_ORIGIN}${path}` };
}

type CourseText = {
  slug: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
};

/** Resumen para los resultados de Google, sin cortar palabras. */
export function courseSummary(c: CourseText, max = 155) {
  const text = (c.description || c.subtitle || "Curso online con certificado a tu nombre.")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

export function courseHead(c: CourseText) {
  const title = `${c.title} · Academia Lorena Bahos`;
  const description = courseSummary(c);
  const link = canonical(`/cursos/${encodeURIComponent(c.slug)}`);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: link.href },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [link],
  };
}

export function sitemapXml(slugs: string[]) {
  const paths = ["/", ...slugs.map((s) => `/cursos/${encodeURIComponent(s)}`), "/privacidad"];
  const urls = paths.map((p) => `  <url><loc>${ACADEMY_ORIGIN}${p}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
