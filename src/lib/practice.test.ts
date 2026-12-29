import { describe, expect, it } from "vitest";
import { CRITERIA, gradePoints, isApproved, isComplete, type Level, type Levels } from "./practice";

const all = (level: Level, except: Levels = {}): Levels => ({
  ...Object.fromEntries(CRITERIA.map((c) => [c.id, level])),
  ...except,
});

describe("rúbrica de la práctica", () => {
  it("suma 100 puntos en 17 criterios", () => {
    expect(CRITERIA).toHaveLength(17);
    expect(gradePoints(all("done"))).toBe(100);
    expect(gradePoints(all("partial"))).toBe(50);
  });
  it("aprueba desde 80 exactos y no redondea hacia arriba", () => {
    // 100 - 12 - 8 = 80
    expect(isApproved(all("done", { e3: "missing", e5: "missing" }), [])).toBe(true);
    // 100 - 12 - 7 - 1,5 = 79,5
    const almost = all("done", { e3: "missing", p4: "missing", p3: "partial" });
    expect(gradePoints(almost)).toBe(79.5);
    expect(isApproved(almost, [])).toBe(false);
  });
  it("un motivo de seguridad obliga a repetir aunque tenga 100", () => {
    expect(isApproved(all("done"), ["Extrae una lesión inflamada"])).toBe(false);
  });
  it("no aprueba si falta calificar un criterio", () => {
    const { e3: _e3, ...incomplete } = all("done");
    expect(isComplete(incomplete)).toBe(false);
    expect(isApproved(incomplete, [])).toBe(false);
  });
});
