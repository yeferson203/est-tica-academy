import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { signVideoUrl } from "./bunny.server";

const bunny = "https://player.mediadelivery.net/embed/759/abc-def";

describe("signVideoUrl", () => {
  it("signs Bunny videos with key + video id + expiry in seconds", () => {
    const url = new URL(signVideoUrl(bunny, "clave", 1_000_000));
    expect(url.searchParams.get("expires")).toBe("22600");
    expect(url.searchParams.get("token")).toBe(
      createHash("sha256").update("claveabc-def22600").digest("hex"),
    );
  });
  it("leaves other sites and missing keys untouched", () => {
    expect(signVideoUrl(bunny, "")).toBe(bunny);
    const yt = "https://www.youtube-nocookie.com/embed/0Nk4QnkJZ0E?rel=0";
    expect(signVideoUrl(yt, "clave")).toBe(yt);
  });
});
