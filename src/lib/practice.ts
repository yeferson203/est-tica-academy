/** Rúbrica de la evaluación práctica (documento R35) y reglas de aprobación. */
export const PASS_POINTS = 80;

export const LEVELS = { done: 1, partial: 0.5, missing: 0 } as const;
export type Level = keyof typeof LEVELS;
export const LEVEL_LABELS: Record<Level, string> = {
  done: "Logrado",
  partial: "En proceso",
  missing: "No logrado",
};

export const RUBRIC = [
  {
    phase: "P · Preparar",
    criteria: [
      { id: "p1", points: 4, label: "Cabina, materiales y superficies listos" },
      { id: "p2", points: 6, label: "Entrevista, contraindicaciones y consentimiento" },
      { id: "p3", points: 3, label: "Acomodación y trato a la modelo" },
      { id: "p4", points: 7, label: "Higiene de manos, guantes y mascarilla" },
    ],
  },
  {
    phase: "I · Identificar",
    criteria: [
      { id: "i1", points: 6, label: "Desmaquillado y limpieza sin fricción" },
      { id: "i2", points: 5, label: "Retirada, secado y tónico" },
      { id: "i3", points: 4, label: "Inspección con lupa" },
      { id: "i4", points: 5, label: "Explica el tipo y la condición de la piel" },
    ],
  },
  {
    phase: "E · Ejecutar",
    criteria: [
      { id: "e1", points: 7, label: "Elige bien el exfoliante y controla el tiempo" },
      { id: "e2", points: 6, label: "Emoliencia según la tolerancia" },
      { id: "e3", points: 12, label: "Extracción segura, sin forzar" },
      { id: "e4", points: 7, label: "Antisepsia y cuidado posterior" },
      { id: "e5", points: 8, label: "Mascarilla: elección, aplicación y retirada" },
    ],
  },
  {
    phase: "L · Lograr continuidad",
    criteria: [
      { id: "l1", points: 6, label: "Sérum, crema y protector solar" },
      { id: "l2", points: 4, label: "Resultado explicado sin promesas" },
      { id: "l3", points: 5, label: "Recomendaciones claras y seguimiento" },
      { id: "l4", points: 5, label: "Ficha y plan domiciliario completos" },
    ],
  },
] as const;

export const CRITERIA = RUBRIC.flatMap((r) => [...r.criteria]);

/** Con cualquiera de estos motivos se repite el video, sin importar el puntaje. */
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
  return CRITERIA.every((c) => (levels[c.id] ?? "") in LEVELS);
}

export function gradePoints(levels: Levels) {
  return CRITERIA.reduce((sum, c) => sum + c.points * (LEVELS[levels[c.id]!] ?? 0), 0);
}

export function isApproved(levels: Levels, reasons: readonly string[]) {
  return isComplete(levels) && reasons.length === 0 && gradePoints(levels) >= PASS_POINTS;
}
