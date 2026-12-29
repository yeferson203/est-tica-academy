import img1 from "@/assets/curso-1.jpg";
import img2 from "@/assets/curso-2.jpg";
import img3 from "@/assets/curso-3.jpg";

const fallback: Record<string, string> = {
  "cuidado-facial-esencial": img1,
  "limpieza-facial-profunda": img2,
  "masaje-facial-drenaje": img3,
};

export function courseImage(c: { slug: string; image_url?: string | null }) {
  return c.image_url || fallback[c.slug] || img1;
}

export function formatCOP(v: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(v);
}

/** Score percentage, rounded. */
export function scorePercent(correct: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

/** Intentos del examen por alumna. Cuenta la nota más alta. */
export const MAX_QUIZ_ATTEMPTS = 3;
