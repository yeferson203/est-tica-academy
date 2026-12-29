import { describe, expect, it } from "vitest";
import { courseHead, courseSummary, sitemapXml } from "./seo";

const course = { slug: "limpieza", title: "Limpieza Facial", description: "palabra ".repeat(40) };

describe("datos para buscadores", () => {
  it("cada curso lleva su propio título y dirección oficial", () => {
    const head = courseHead(course);
    expect(head.meta[0]).toEqual({ title: "Limpieza Facial · Academia Lorena Bahos" });
    expect(head.links[0]!.href).toBe("https://academia.mglorenabahos.com/cursos/limpieza");
  });
  it("resume sin cortar palabras", () => {
    const text = courseSummary(course);
    expect(text.length).toBeLessThanOrEqual(155);
    expect(text).toMatch(/palabra…$/);
  });
  it("el mapa lista la portada y los cursos recibidos", () => {
    const xml = sitemapXml(["limpieza", "a&b"]);
    expect(xml.match(/<loc>/g)).toHaveLength(4);
    expect(xml).toContain("/cursos/a%26b<");
  });
});
