import { describe, expect, it } from "vitest";
import { fileExtension, formatSize, groupBySection } from "./files";

const file = (id: string, section: string) => ({
  id,
  section,
  title: id,
  path: `curso/${id}.pdf`,
  size_bytes: 1,
});

describe("documentos del curso", () => {
  it("agrupa por sección sin cambiar el orden", () => {
    const groups = groupBySection([file("a", "1"), file("b", "2"), file("c", "1")]);
    expect(groups.map((g) => [g.section, g.files.map((f) => f.id)])).toEqual([
      ["1", ["a", "c"]],
      ["2", ["b"]],
    ]);
  });
  it("muestra el tamaño y reconoce el tipo", () => {
    expect(formatSize(300)).toBe("1 KB");
    expect(formatSize(411_673)).toBe("412 KB");
    expect(formatSize(8_500_000)).toBe("8,5 MB");
    expect(fileExtension("a/b.c/Guia.PDF")).toBe("pdf");
  });
});
