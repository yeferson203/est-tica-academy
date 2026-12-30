import { describe, expect, it } from "vitest";
import { playerEvent, toEmbedUrl, withAutoplay } from "./video";

describe("toEmbedUrl", () => {
  it.each([
    [
      "https://www.youtube.com/watch?t=5&v=0Nk4QnkJZ0E",
      "https://www.youtube-nocookie.com/embed/0Nk4QnkJZ0E?rel=0",
    ],
    [
      "https://youtu.be/0Nk4QnkJZ0E?si=x",
      "https://www.youtube-nocookie.com/embed/0Nk4QnkJZ0E?rel=0",
    ],
    ["https://vimeo.com/123456/ab12cd", "https://player.vimeo.com/video/123456?h=ab12cd"],
    [
      "https://player.vimeo.com/video/123456?h=ab12cd",
      "https://player.vimeo.com/video/123456?h=ab12cd",
    ],
    [
      "https://iframe.mediadelivery.net/embed/99/abc-def",
      "https://iframe.mediadelivery.net/embed/99/abc-def",
    ],
    [
      "https://drive.google.com/file/d/xyz/view?usp=sharing",
      "https://drive.google.com/file/d/xyz/preview",
    ],
  ])("converts %s", (input, output) => expect(toEmbedUrl(input)).toBe(output));

  it.each([
    "javascript:alert(1)",
    "https://evil.example/youtube.com/embed/0Nk4QnkJZ0E",
    "texto",
    "",
    null,
  ])("rejects %s", (input) => expect(toEmbedUrl(input)).toBeNull());
});

describe("reproductor de Bunny", () => {
  const bunny = "https://player.mediadelivery.net";
  const ended = JSON.stringify({ context: "player.js", event: "ended" });

  it("reconoce cuando termina el video", () => expect(playerEvent(bunny, ended)).toBe("ended"));

  it.each([
    ["https://evil.example", ended],
    [bunny, "texto"],
    [bunny, "null"],
    [bunny, { event: "ended" }],
    [bunny, JSON.stringify({ context: "otro", event: "ended" })],
  ])("ignora mensajes ajenos (%s)", (origin, data) => expect(playerEvent(origin, data)).toBeNull());

  it("inicia solo sin perder la firma del enlace", () => {
    expect(withAutoplay(`${bunny}/embed/1/a?token=t&expires=2`)).toBe(
      `${bunny}/embed/1/a?token=t&expires=2&autoplay=true`,
    );
    expect(withAutoplay("https://player.vimeo.com/video/1")).toBe(
      "https://player.vimeo.com/video/1",
    );
  });
});
