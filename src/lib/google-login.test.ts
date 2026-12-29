import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { googleLoginUrl, readGoogleReturn } from "./google-login";

beforeEach(() => sessionStorage.clear());

describe("ingreso con Google", () => {
  it("vuelve a nuestro dominio y siempre pide elegir la cuenta", async () => {
    const url = new URL(await googleLoginUrl("https://academia.example"));
    expect(url.searchParams.get("redirect_uri")).toBe("https://academia.example/auth");
    expect(url.searchParams.get("prompt")).toBe("select_account");
    expect(url.href).not.toContain("supabase");
  });
  it("acepta la respuesta propia una sola vez, con el nonce original", async () => {
    const url = new URL(await googleLoginUrl("https://academia.example"));
    const hash = `#id_token=abc&state=${url.searchParams.get("state")}`;
    const result = readGoogleReturn(hash);
    if (result.kind !== "token") throw new Error(result.kind);
    expect(createHash("sha256").update(result.nonce).digest("hex")).toBe(
      url.searchParams.get("nonce"),
    );
    expect(readGoogleReturn(hash).kind).toBe("invalid");
  });
  it("rechaza una respuesta que no pedimos y reconoce la cancelación", async () => {
    await googleLoginUrl("https://academia.example");
    expect(readGoogleReturn("#id_token=abc&state=otro").kind).toBe("invalid");
    expect(readGoogleReturn("#error=access_denied").kind).toBe("cancelled");
    expect(readGoogleReturn("").kind).toBe("none");
  });
});
