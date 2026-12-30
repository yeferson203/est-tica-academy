// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

const BUNNY = "https://player.mediadelivery.net";
vi.mock("@/lib/academy.functions", () => ({ lessonVideo: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  useServerFn: () => async (o: { data: { demo: boolean } }) => ({
    url: `https://player.mediadelivery.net/embed/1/${o.data.demo ? "demo" : "main"}?token=t`,
  }),
}));

import { LessonVideos } from "./lesson-videos";

it("muestra un solo video y pasa a la demostración cuando termina la explicación", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const box = document.body.appendChild(document.createElement("div"));
  const root = createRoot(box);
  const frames = () => [...box.querySelectorAll("iframe")].map((f) => f.getAttribute("src"));
  const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 30)));
  const ended = (source: Window | null) =>
    act(async () => {
      const data = JSON.stringify({ context: "player.js", event: "ended" });
      window.dispatchEvent(new MessageEvent("message", { origin: BUNNY, data, source }));
    });

  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <LessonVideos
          reviewing={false}
          lesson={{ id: "l", title: "Cabina", video_url: "a", demo_video_url: "b" }}
        />
      </QueryClientProvider>,
    ),
  );
  await settle();
  expect(frames()).toEqual([`${BUNNY}/embed/1/main?token=t`]);

  await ended(window);
  await settle();
  expect(frames()).toEqual([`${BUNNY}/embed/1/main?token=t`]);

  await ended(box.querySelector("iframe")!.contentWindow);
  await settle();
  expect(frames()).toEqual([`${BUNNY}/embed/1/demo?token=t&autoplay=true`]);

  await act(async () => box.querySelector("button")!.click());
  await settle();
  expect(frames()).toEqual([`${BUNNY}/embed/1/main?token=t&autoplay=true`]);
  await act(async () => root.unmount());
});
