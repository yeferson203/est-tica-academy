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
  const time = (seconds: number, source = box.querySelector("iframe")!.contentWindow) =>
    act(async () => {
      const data = JSON.stringify({
        context: "player.js",
        event: "timeupdate",
        value: { seconds, duration: 77.4 },
      });
      window.dispatchEvent(new MessageEvent("message", { origin: BUNNY, data, source }));
    });

  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <LessonVideos
          courseSlug="limpieza-facial-metodo-piel"
          reviewing={false}
          lesson={{ id: "l", title: "Cabina", video_url: "a", demo_video_url: "b" }}
        />
      </QueryClientProvider>,
    ),
  );
  await settle();
  expect(frames()).toEqual([`${BUNNY}/embed/1/main?token=t`]);

  const button = (text: string) =>
    [...box.querySelectorAll("button")].find((b) => b.textContent!.includes(text));
  await time(30);
  await time(72.2, window);
  expect(button("En 5 s")).toBeUndefined();

  // Llega el recuadro: la explicación queda pausada y nada suena hasta que acabe la cuenta.
  vi.useFakeTimers();
  await time(72.2);
  expect(button("En 5 s")).toBeDefined();
  await time(72.5);
  for (let i = 0; i < 2; i++) await act(async () => vi.advanceTimersByTime(1000));
  expect(button("En 3 s")).toBeDefined();

  // «Esperar» detiene la cuenta.
  await act(async () => button("Esperar")!.click());
  await act(async () => vi.advanceTimersByTime(20000));
  expect(frames()).toEqual([`${BUNNY}/embed/1/main?token=t`]);
  vi.useRealTimers();
  await act(async () => button("Reproducir")!.click());
  await settle();
  expect(frames()).toEqual([`${BUNNY}/embed/1/demo?token=t&autoplay=true`]);

  // Volver a la explicación, y esta vez dejar que la cuenta termine sola.
  await act(async () => button("1. Explicación")!.click());
  await settle();
  expect(frames()).toEqual([`${BUNNY}/embed/1/main?token=t&autoplay=true`]);
  vi.useFakeTimers();
  await time(73);
  for (let i = 0; i < 5; i++) await act(async () => vi.advanceTimersByTime(1000));
  vi.useRealTimers();
  await settle();
  expect(frames()).toEqual([`${BUNNY}/embed/1/demo?token=t&autoplay=true`]);
  await act(async () => root.unmount());
});
