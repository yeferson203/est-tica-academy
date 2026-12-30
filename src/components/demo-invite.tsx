import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SECONDS = 5;
const RING = 2 * Math.PI * 46;

/** El recuadro con el que cierra la explicación, ahora como botón: cuenta 5 segundos y sigue solo. */
export function DemoInvite({ title, onPlay }: { title: string; onPlay: () => void }) {
  const [left, setLeft] = useState(SECONDS);
  const [waiting, setWaiting] = useState(false);
  const play = useRef(onPlay);
  useEffect(() => {
    play.current = onPlay;
  });
  useEffect(() => {
    if (waiting) return;
    if (left === 0) return play.current();
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, waiting]);
  return (
    <div className="@container absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#fdfcf8,#f3eee0_65%,#e6dcc4)] text-center text-ink">
      <p className="absolute inset-x-0 top-[6%] @lg:top-[8%] font-serif text-[clamp(1.25rem,5cqw,3rem)] leading-tight">
        Ahora míralo <em className="text-[#a07a2c]">en la práctica</em>
      </p>
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Reproducir la demostración: ${title}`}
        className="absolute left-1/2 top-[22%] @lg:top-[27%] flex aspect-video w-[56%] @lg:w-[46%] -translate-x-1/2 flex-col items-center justify-between rounded-xl bg-[linear-gradient(135deg,#372d22,#6d5129_55%,#c39d4b)] p-[clamp(0.6rem,2cqw,1.25rem)] text-white shadow-2xl transition hover:brightness-110"
      >
        <span className="relative my-auto grid w-[clamp(3rem,11cqw,5.5rem)] place-items-center">
          <svg viewBox="0 0 100 100" className="w-full -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="40" fill="#fffdf6" />
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="#f0d48a"
              strokeWidth="5"
              strokeDasharray={RING}
              strokeDashoffset={waiting ? RING : (RING * left) / SECONDS}
              className="transition-[stroke-dashoffset] duration-1000 ease-linear"
            />
          </svg>
          <Play className="absolute h-[34%] w-[34%] translate-x-[6%] fill-[#7a5a1e] text-[#7a5a1e]" />
        </span>
        <span className="flex w-full items-baseline justify-between gap-3">
          <span className="text-left font-serif text-[clamp(0.95rem,2.5cqw,1.35rem)] leading-tight">
            Demostración<span className="hidden @lg:inline"> paso a paso</span>
          </span>
          <span className="shrink-0 text-[clamp(0.7rem,1.7cqw,0.875rem)]" aria-live="polite">
            {waiting ? "Reproducir" : `En ${left} s`}
          </span>
        </span>
      </button>
      {!waiting && (
        <button
          type="button"
          onClick={() => setWaiting(true)}
          className="absolute bottom-[1%] @lg:bottom-[4%] left-1/2 -translate-x-1/2 px-3 py-1 text-[clamp(0.75rem,1.8cqw,0.9rem)] underline underline-offset-4 hover:text-[#7a5a1e]"
        >
          Esperar
        </button>
      )}
    </div>
  );
}
