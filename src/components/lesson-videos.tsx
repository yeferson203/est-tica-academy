import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { lessonVideo } from "@/lib/academy.functions";
import { DemoInvite } from "@/components/demo-invite";
import { isDemoTime, playerCommand, playerEvent, withAutoplay } from "@/lib/video";

type LessonWithVideos = {
  id: string;
  title: string;
  video_url: string | null;
  demo_video_url: string | null;
};

/** Un solo reproductor: al terminar la explicación sigue la demostración, nunca suenan las dos. */
export function LessonVideos({
  courseSlug,
  lesson,
  reviewing,
}: {
  courseSlug: string;
  lesson: LessonWithVideos;
  reviewing: boolean;
}) {
  const both = !!lesson.video_url && !!lesson.demo_video_url;
  const [demo, setDemo] = useState(!lesson.video_url && !!lesson.demo_video_url);
  const [plays, setPlays] = useState(0);
  const [inviting, setInviting] = useState(false);
  const show = (next: boolean) => {
    setDemo(next);
    setInviting(false);
    setPlays((n) => n + 1);
  };
  return (
    <div>
      <div className="relative">
        <LessonVideo
          key={plays}
          courseSlug={courseSlug}
          lesson={lesson}
          reviewing={reviewing}
          demo={demo}
          autoplay={plays > 0}
          onDemoTime={both && !demo ? () => setInviting(true) : undefined}
        />
        {inviting && <DemoInvite title={lesson.title} onPlay={() => show(true)} />}
      </div>
      {both && (
        <div className="mt-4 flex flex-wrap gap-3">
          {[
            { value: false, label: "1. Explicación" },
            { value: true, label: "2. Demostración paso a paso" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={demo === o.value}
              onClick={() => (inviting || demo !== o.value) && show(o.value)}
              className={`rounded-full border px-5 py-2.5 text-sm transition ${demo === o.value ? "border-gold bg-accent" : "border-border hover:border-gold"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function LessonVideo({
  courseSlug,
  lesson,
  reviewing,
  demo,
  autoplay,
  onDemoTime,
}: {
  courseSlug: string;
  lesson: LessonWithVideos;
  reviewing: boolean;
  demo: boolean;
  autoplay: boolean;
  onDemoTime?: (() => void) | undefined;
}) {
  const getVideo = useServerFn(lessonVideo);
  const frame = useRef<HTMLIFrameElement>(null);
  const demoTime = useRef(onDemoTime);
  useEffect(() => {
    demoTime.current = onDemoTime;
  });
  const video = demo ? lesson.demo_video_url : lesson.video_url;
  const { data, isError } = useQuery({
    queryKey: ["lesson-video", lesson.id, demo, video],
    enabled: !!video,
    queryFn: () => getVideo({ data: { lessonId: lesson.id, demo } }),
    // El enlace vence a las 6 horas. No se renueva al volver a la pestaña para no cortar el video.
    staleTime: 5 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useEffect(() => {
    const send = (...command: Parameters<typeof playerCommand>) =>
      frame.current?.contentWindow?.postMessage(playerCommand(...command), "*");
    // El reproductor ignora lo que le llega antes de estar listo: se insiste hasta que responda.
    const timer = setInterval(() => send("addEventListener", "ready"), 1000);
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const message = playerEvent(e.origin, e.data);
      if (message?.event === "ready") {
        clearInterval(timer);
        send("addEventListener", "timeupdate");
        send("addEventListener", "ended");
      }
      if (message && demoTime.current && isDemoTime(courseSlug, message)) {
        send("pause");
        // En pantalla completa solo se ve el reproductor: se sale para que aparezca la invitación.
        if (document.fullscreenElement) void document.exitFullscreen();
        demoTime.current();
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      clearInterval(timer);
      window.removeEventListener("message", onMessage);
    };
  }, [courseSlug]);
  if (!video)
    return reviewing ? (
      <div className="grid aspect-video place-items-center border border-dashed border-border bg-card text-sm text-muted-foreground">
        Esta lección aún no tiene video.
      </div>
    ) : null;
  return (
    <div className="grid aspect-video place-items-center overflow-hidden bg-ink text-sm text-white/70">
      {data?.url ? (
        <iframe
          ref={frame}
          src={autoplay ? withAutoplay(data.url) : data.url}
          title={demo ? `Demostración: ${lesson.title}` : lesson.title}
          className="h-full w-full"
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : isError || data ? (
        "No pudimos cargar el video. Recarga la página."
      ) : (
        "Cargando video…"
      )}
    </div>
  );
}
