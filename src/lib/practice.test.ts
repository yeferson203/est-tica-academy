import { describe, expect, it } from "vitest";
import { CRITERIA, isApproved, isComplete, type Level, type Levels } from "./practice";

const all = (level: Level, except: Levels = {}): Levels => ({
  ...Object.fromEntries(CRITERIA.map((c) => [c.id, level])),
  ...except,
});

describe("rúbrica de la práctica", () => {
  it("tiene 17 criterios y no lleva puntos", () => {
    expect(CRITERIA).toHaveLength(17);
    expect(CRITERIA.every((c) => !("points" in c))).toBe(true);
  });
  it("queda lograda si no hay nada por practicar", () => {
    expect(isApproved(all("done"), [])).toBe(true);
    expect(isApproved(all("done", { e3: "partial" }), [])).toBe(true);
    expect(isApproved(all("done", { e3: "missing" }), [])).toBe(false);
  });
  it("un motivo de seguridad deja correcciones aunque todo esté logrado", () => {
    expect(isApproved(all("done"), ["Extrae una lesión inflamada"])).toBe(false);
  });
  it("no queda lograda si falta revisar un criterio", () => {
    const { e3: _e3, ...incomplete } = all("done");
    expect(isComplete(incomplete)).toBe(false);
    expect(isApproved(incomplete, [])).toBe(false);
  });
});
