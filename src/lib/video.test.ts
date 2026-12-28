import { describe, expect, it } from "vitest";
import { toEmbedUrl } from "./video";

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
