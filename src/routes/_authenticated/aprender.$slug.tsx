import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Award, CheckCircle2, Circle, FolderOpen, Video } from "lucide-react";
import { CourseLibrary, FileList } from "@/components/course-files";
import { PracticePanel } from "@/components/practice-panel";
import { supabase } from "@/integrations/supabase/client";
import { issueCertificate, lessonVideo, submitQuiz } from "@/lib/academy.functions";

export const Route = createFileRoute("/_authenticated/aprender/$slug")({
  head: () => ({
    meta: [
      { title: "Aula virtual · Academia Lorena Bahos" },
      { name: "description", content: "Lecciones, examen final y certificado." },
      { property: "og:title", content: "Aula virtual" },
      { property: "og:description", content: "Avanza en tus lecciones." },
    ],
  }),
  component: Classroom,
});

function Classroom() {
  const { slug } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [active, setActive] = useState<string | "quiz" | "library" | "practice" | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["classroom", slug],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data: course } = await supabase
        .from("courses")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (!course) return null;
      const [
        { data: access },
        { data: lessons },
        { data: prog },
        { data: quiz },
        { data: attempts },
        { data: cert },
        { data: profile },
        files,
        practice,
      ] = await Promise.all([
        supabase.rpc("course_access", { _course_id: course.id }),
        supabase.from("lessons").select("*").eq("course_id", course.id).order("position"),
        supabase
          .from("lesson_progress")
          .select("lesson_id")
          .eq("course_id", course.id)
          .eq("user_id", u.user!.id),
        supabase.rpc("course_quiz", { _course_id: course.id }),
        supabase
          .from("quiz_attempts")
          .select("score,passed")
          .eq("course_id", course.id)
          .eq("user_id", u.user!.id)
          .order("score", { ascending: false })
          .limit(1),
        supabase
          .from("certificates")
          .select("id")
          .eq("course_id", course.id)
          .eq("user_id", u.user!.id)
          .maybeSingle(),
        supabase.from("profiles").select("full_name").eq("id", u.user!.id).maybeSingle(),
        supabase
          .from("course_files")
          .select("id, section, title, path, size_bytes, lesson_files(lesson_id)")
          .eq("course_id", course.id)
          .order("position"),
        supabase
          .from("practice_submissions")
          .select("*")
          .eq("course_id", course.id)
          .eq("user_id", u.user!.id)
          .order("created_at", { ascending: false }),
      ]);
      // Sin documentos el curso se puede seguir igual.
      if (files.error) console.error("Could not load course files:", files.error);
      if (practice.error) console.error("Could not load practice:", practice.error);
      return {
        course,
        practice: practice.data ?? [],
        files: files.data ?? [],
        access,
        lessons: lessons ?? [],
        done: new Set((prog ?? []).map((p) => p.lesson_id)),
        quiz: quiz ?? [],
        best: attempts?.[0],
        cert,
        fullName: profile?.full_name ?? u.user!.user_metadata?.["full_name"] ?? "",
        userId: u.user!.id,
      };
    },
  });

  useEffect(() => {
    if (data && !active) setActive(data.lessons[0]?.id ?? "quiz");
  }, [data, active]);

  if (isLoading) return <p className="p-16 text-center text-muted-foreground">Cargando…</p>;
  if (!data) return <p className="p-16 text-center">Curso no encontrado.</p>;
  if (!data.access)
    return (
      <div className="p-16 text-center">
        <p>Aún no tienes acceso a este curso.</p>
        <Link
          to="/cursos/$slug"
          params={{ slug }}
          className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-xs uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white"
        >
          Ver curso
        </Link>
      </div>
    );

  const reviewing = data.access === "review";
  // Las lecciones seguidas del mismo módulo se muestran juntas.
  const modules: { name: string | null; lessons: typeof data.lessons }[] = [];
  for (const l of data.lessons) {
    const last = modules.at(-1);
    if (last && last.name === l.module) last.lessons.push(l);
    else modules.push({ name: l.module, lessons: [l] });
  }
  const allDone = data.lessons.every((l) => data.done.has(l.id));
  const lesson = data.lessons.find((l) => l.id === active);
  const lessonFiles = data.files.filter((f) => f.lesson_files.some((x) => x.lesson_id === active));
  const refresh = () => qc.invalidateQueries({ queryKey: ["classroom", slug] });

  async function markDone(id: string) {
    const { error } = await supabase
      .from("lesson_progress")
      .insert({ lesson_id: id, course_id: data!.course.id, user_id: data!.userId });
    if (error && !error.message.includes("duplicate")) {
      toast.error("No se pudo guardar");
      return;
    }
    await refresh();
    const idx = data!.lessons.findIndex((l) => l.id === id);
    setActive(data!.lessons[idx + 1]?.id ?? "quiz");
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 md:grid-cols-[280px_1fr]">
      {reviewing && (
        <p className="border border-gold/50 bg-card px-5 py-3 text-sm text-muted-foreground md:col-span-2">
          <strong className="font-medium text-gold">Modo revisión.</strong> Ves el curso como lo
          verá una alumna, sin comprarlo. El examen está abierto y no se emite certificado.
        </p>
      )}
      <aside className="order-last h-fit border border-border bg-card p-4 md:sticky md:top-24 md:order-none md:max-h-[calc(100vh-7rem)] md:overflow-y-auto">
        <p className="eyebrow px-2">Curso</p>
        <h2 className="px-2 pt-1 text-2xl leading-tight">{data.course.title}</h2>
        <ul className="mt-4 space-y-1">
          {modules.map((m) => {
            const items = m.lessons.map((l) => (
              <button
                key={l.id}
                onClick={() => setActive(l.id)}
                className={`flex w-full items-start gap-3 rounded-lg px-2 py-2.5 text-left text-sm ${active === l.id ? "bg-accent" : "hover:bg-muted"}`}
              >
                {data.done.has(l.id) ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span>
                  {data.lessons.indexOf(l) + 1}. {l.title}
                </span>
              </button>
            ));
            return (
              <li key={m.lessons[0]!.id}>
                {m.name ? (
                  <details open={m.lessons.some((l) => l.id === active)}>
                    <summary className="cursor-pointer rounded-lg px-2 py-2.5 text-sm font-medium hover:bg-muted">
                      {m.name}
                    </summary>
                    {items}
                  </details>
                ) : (
                  items
                )}
              </li>
            );
          })}
          {data.files.length > 0 && (
            <li>
              <button
                onClick={() => setActive("library")}
                className={`flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm ${active === "library" ? "bg-accent" : "hover:bg-muted"}`}
              >
                <FolderOpen className="h-4 w-4 text-gold" /> Biblioteca de material
              </button>
            </li>
          )}
          {data.course.requires_practice && (
            <li>
              <button
                onClick={() => setActive("practice")}
                className={`flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm ${active === "practice" ? "bg-accent" : "hover:bg-muted"}`}
              >
                <Video className="h-4 w-4 text-gold" /> Práctica final
              </button>
            </li>
          )}
          <li>
            <button
              onClick={() => setActive("quiz")}
              className={`flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm ${active === "quiz" ? "bg-accent" : "hover:bg-muted"}`}
            >
              <Award className="h-4 w-4 text-gold" /> Examen y certificado
            </button>
          </li>
        </ul>
      </aside>

      <section>
        {lesson ? (
          <article>
            <LessonVideo key={lesson.id} lesson={lesson} reviewing={reviewing} />
            <h1 className="mt-8 text-4xl">{lesson.title}</h1>
            <div className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">
              {lesson.content}
            </div>
            {lessonFiles.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-4 text-2xl">Material de esta lección</h2>
                <FileList key={lesson.id} files={lessonFiles} />
              </div>
            )}
            <div className="mt-8">
              {data.done.has(lesson.id) ? (
                <p className="flex items-center gap-2 text-sm text-gold">
                  <CheckCircle2 className="h-4 w-4" /> Lección completada
                </p>
              ) : (
                <button
                  onClick={() => markDone(lesson.id)}
                  className="rounded-full bg-primary px-7 py-3.5 text-xs uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white"
                >
                  Marcar como completada
                </button>
              )}
            </div>
          </article>
        ) : active === "library" ? (
          <CourseLibrary files={data.files} />
        ) : active === "practice" ? (
          <PracticePanel
            courseId={data.course.id}
            userId={data.userId}
            submissions={data.practice}
            unlocked={allDone && !!data.best?.passed}
            reviewing={reviewing}
            onChange={refresh}
            onCertificate={() => setActive("quiz")}
          />
        ) : (
          <QuizPanel
            courseId={data.course.id}
            quiz={data.quiz}
            allDone={allDone || reviewing}
            reviewing={reviewing}
            best={data.best}
            certId={data.cert?.id}
            defaultName={data.fullName}
            passScore={data.course.pass_score}
            practicePending={
              data.course.requires_practice && data.practice[0]?.status !== "approved"
            }
            onPractice={() => setActive("practice")}
            onChange={refresh}
            onCert={(id) => navigate({ to: "/certificado/$id", params: { id } })}
          />
        )}
      </section>
    </div>
  );
}

function LessonVideo({
  lesson,
  reviewing,
}: {
  lesson: { id: string; title: string; video_url: string | null };
  reviewing: boolean;
}) {
  const getVideo = useServerFn(lessonVideo);
  const { data, isError } = useQuery({
    queryKey: ["lesson-video", lesson.id, lesson.video_url],
    enabled: !!lesson.video_url,
    queryFn: () => getVideo({ data: { lessonId: lesson.id } }),
    // El enlace vence a las 6 horas. No se renueva al volver a la pestaña para no cortar el video.
    staleTime: 5 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  if (!lesson.video_url)
    return reviewing ? (
      <div className="grid aspect-video place-items-center border border-dashed border-border bg-card text-sm text-muted-foreground">
        Esta lección aún no tiene video.
      </div>
    ) : null;
  return (
    <div className="grid aspect-video place-items-center overflow-hidden bg-ink text-sm text-white/70">
      {data?.url ? (
        <iframe
          src={data.url}
          title={lesson.title}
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

function QuizPanel(props: {
  courseId: string;
  quiz: { id: string; question: string; options: unknown }[];
  allDone: boolean;
  reviewing: boolean;
  best?: { score: number; passed: boolean } | undefined;
  certId?: string | undefined;
  defaultName: string;
  passScore: number;
  practicePending: boolean;
  onPractice: () => void;
  onChange: () => void;
  onCert: (id: string) => void;
}) {
  const submit = useServerFn(submitQuiz);
  const issue = useServerFn(issueCertificate);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [name, setName] = useState(props.defaultName);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);

  if (props.certId)
    return (
      <div className="border border-border bg-card p-10 text-center">
        <Award className="mx-auto h-10 w-10 text-gold" />
        <h1 className="mt-4 text-4xl">¡Curso completado!</h1>
        <button
          onClick={() => props.onCert(props.certId!)}
          className="mt-6 rounded-full bg-gold px-7 py-3.5 text-xs uppercase tracking-[0.12em] text-gold-foreground"
        >
          Ver mi certificado
        </button>
      </div>
    );

  if (!props.allDone)
    return (
      <div className="border border-border bg-card p-10 text-center">
        <h1 className="text-4xl">Examen final</h1>
        <p className="mt-3 text-muted-foreground">
          Completa todas las lecciones para desbloquear el examen.
        </p>
      </div>
    );

  const passed = result?.passed || props.best?.passed;

  if (!passed && !props.quiz.length)
    return (
      <div className="border border-border bg-card p-10 text-center">
        <h1 className="text-4xl">Examen final</h1>
        <p className="mt-3 text-muted-foreground">
          El examen de este curso aún no está disponible.
        </p>
      </div>
    );

  async function doSubmit() {
    if (Object.keys(answers).length < props.quiz.length) {
      toast.error("Responde todas las preguntas");
      return;
    }
    setBusy(true);
    try {
      const r = await submit({ data: { courseId: props.courseId, answers } });
      setResult(r);
      toast[r.passed ? "success" : "error"](
        r.passed
          ? `¡Aprobaste con ${r.score}%!`
          : `Obtuviste ${r.score}%. Necesitas ${props.passScore}%.`,
      );
      props.onChange();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function doIssue() {
    setBusy(true);
    try {
      const r = await issue({ data: { courseId: props.courseId, fullName: name } });
      props.onCert(r.id);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  }

  if (passed && props.reviewing)
    return (
      <div className="border border-border bg-card p-10">
        <p className="eyebrow">Aprobado · {result?.score ?? props.best?.score}%</p>
        <h1 className="mt-3 text-4xl">El examen funciona</h1>
        <p className="mt-3 text-muted-foreground">
          {props.practicePending
            ? "Aquí la alumna pasa a su práctica final. Cuando la apruebes, escribe su nombre y recibe el certificado. En modo revisión no se emite."
            : "Aquí la alumna escribe su nombre y recibe el certificado. En modo revisión no se emite."}
        </p>
      </div>
    );

  if (passed && props.practicePending)
    return (
      <div className="border border-border bg-card p-10">
        <p className="eyebrow">Examen aprobado · {result?.score ?? props.best?.score}%</p>
        <h1 className="mt-3 text-4xl">Ahora, tu práctica final</h1>
        <p className="mt-3 text-muted-foreground">
          Tu certificado se habilita cuando Lorena apruebe el video de tu práctica.
        </p>
        <button
          onClick={props.onPractice}
          className="mt-6 rounded-full bg-gold px-7 py-3.5 text-xs uppercase tracking-[0.12em] text-gold-foreground"
        >
          Ir a mi práctica
        </button>
      </div>
    );

  if (passed)
    return (
      <div className="border border-border bg-card p-10">
        <p className="eyebrow">Aprobado · {result?.score ?? props.best?.score}%</p>
        <h1 className="mt-3 text-4xl">
          Tu <em className="text-gold">certificado</em>
        </h1>
        <p className="mt-3 text-muted-foreground">
          Escribe tu nombre tal como quieres que aparezca en el certificado.
        </p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
          placeholder="Nombre completo"
          className="mt-6 w-full rounded-full border border-input bg-background px-5 py-3.5"
        />
        <button
          onClick={doIssue}
          disabled={busy || name.trim().length < 3}
          className="mt-5 rounded-full bg-gold px-7 py-3.5 text-xs uppercase tracking-[0.12em] text-gold-foreground disabled:opacity-60"
        >
          Emitir certificado
        </button>
      </div>
    );

  return (
    <div>
      <p className="eyebrow">Examen final · Aprobación {props.passScore}%</p>
      <h1 className="mt-3 text-4xl">Pon a prueba lo aprendido</h1>
      <ol className="mt-8 space-y-6">
        {props.quiz.map((q, i) => (
          <li key={q.id} className="border border-border bg-card p-6">
            <p className="font-medium">
              {i + 1}. {q.question}
            </p>
            <div className="mt-4 space-y-2">
              {(q.options as string[]).map((opt, oi) => (
                <label
                  key={oi}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm ${answers[q.id] === oi ? "border-gold bg-accent" : "border-border"}`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    checked={answers[q.id] === oi}
                    onChange={() => setAnswers({ ...answers, [q.id]: oi })}
                    className="accent-[var(--gold)]"
                  />
                  {opt}
                </label>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <button
        onClick={doSubmit}
        disabled={busy}
        className="mt-8 rounded-full bg-primary px-7 py-3.5 text-xs uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white disabled:opacity-60"
      >
        {busy ? "Calificando…" : "Enviar respuestas"}
      </button>
    </div>
  );
}
