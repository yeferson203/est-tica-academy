import { describe, expect, it } from "vitest";
import { newAddress } from "./old-address";

const go = (url: string, method = "GET") => newAddress(new Request(url, { method }));

describe("dirección vieja de la academia", () => {
  it("lleva a la misma página en el dominio nuevo", () => {
    expect(go("https://academialorenabahos.netlify.app/certificado/1?a=b")).toBe(
      "https://academia.mglorenabahos.com/certificado/1?a=b",
    );
  });
  it("no mueve el dominio nuevo, los pagos ni las vistas previas", () => {
    expect(go("https://academia.mglorenabahos.com/")).toBeNull();
    expect(go("https://academialorenabahos.netlify.app/api/public/x")).toBeNull();
    expect(go("https://academialorenabahos.netlify.app/", "POST")).toBeNull();
    expect(go("https://deploy-preview-1--academialorenabahos.netlify.app/")).toBeNull();
  });
  it("no se puede usar para salir hacia otro sitio", () => {
    const target = new URL(go("https://academialorenabahos.netlify.app//malo.com")!);
    expect(target.origin).toBe("https://academia.mglorenabahos.com");
  });
});
