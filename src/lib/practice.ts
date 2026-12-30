/** Rúbrica de la evaluación práctica (documento R35). No lleva nota: solo confirma lo aprendido. */
export type Level = "done" | "partial" | "missing";
export const LEVEL_LABELS: Record<Level, string> = {
  done: "Logrado",
  partial: "En proceso",
  missing: "Por practicar",
};

export const RUBRIC = [
  {
    phase: "P · Preparar",
    criteria: [
      { id: "p1", label: "Cabina, materiales y superficies listos" },
      { id: "p2", label: "Entrevista, contraindicaciones y consentimiento" },
      { id: "p3", label: "Acomodación y trato a la modelo" },
      { id: "p4", label: "Higiene de manos, guantes y mascarilla" },
    ],
  },
  {
    phase: "I · Identificar",
    criteria: [
      { id: "i1", label: "Desmaquillado y limpieza sin fricción" },
      { id: "i2", label: "Retirada, secado y tónico" },
      { id: "i3", label: "Inspección con lupa" },
      { id: "i4", label: "Explica el tipo y la condición de la piel" },
    ],
  },
  {
    phase: "E · Ejecutar",
    criteria: [
      { id: "e1", label: "Elige bien el exfoliante y controla el tiempo" },
      { id: "e2", label: "Emoliencia según la tolerancia" },
      { id: "e3", label: "Extracción segura, sin forzar" },
      { id: "e4", label: "Antisepsia y cuidado posterior" },
      { id: "e5", label: "Mascarilla: elección, aplicación y retirada" },
    ],
  },
  {
    phase: "L · Lograr continuidad",
    criteria: [
      { id: "l1", label: "Sérum, crema y protector solar" },
      { id: "l2", label: "Resultado explicado sin promesas" },
      { id: "l3", label: "Recomendaciones claras y seguimiento" },
      { id: "l4", label: "Ficha y plan domiciliario completos" },
    ],
  },
] as const;

export const CRITERIA = RUBRIC.flatMap((r) => [...r.criteria]);

/** Con cualquiera de estos motivos la práctica queda con correcciones. */
export const REPEAT_REASONS = [
  "No hay consentimiento o autorización de imagen",
  "No se lava las manos o no usa guantes",
  "Extrae una lesión inflamada",
  "Sigue a pesar de dolor o sangrado",
  "Usa lancetas, agujas u otro elemento cortante",
  "Ignora una contraindicación",
] as const;

export const PRACTICE_DOCS = [
  { id: "ficha", label: "Ficha de análisis estético diligenciada" },
  { id: "plan", label: "Plan de seguimiento domiciliario" },
  { id: "autorizacion", label: "Autorización de imagen firmada por la modelo" },
] as const;

export type Levels = Record<string, Level>;

export function isComplete(levels: Levels) {
  return CRITERIA.every((c) => (levels[c.id] ?? "") in LEVEL_LABELS);
}

/** Lograda: todo revisado, nada por practicar y sin correcciones de seguridad. */
export function isApproved(levels: Levels, reasons: readonly string[]) {
  return (
    isComplete(levels) && reasons.length === 0 && CRITERIA.every((c) => levels[c.id] !== "missing")
  );
}
