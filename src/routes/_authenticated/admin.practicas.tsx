import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { FileText } from "lucide-react";
import {
  CRITERIA,
  gradePoints,
  isApproved,
  isComplete,
  LEVEL_LABELS,
  LEVELS,
  PASS_POINTS,
  REPEAT_REASONS,
  RUBRIC,
  type Level,
  type Levels,
} from "@/lib/practice";
import { gradePractice, practiceDetail, practiceQueue } from "@/lib/practice.functions";

export const Route = createFileRoute("/_authenticated/admin/practicas")({
  component: Practices,
});

const STATUS: Record<string, string> = {
  sent: "Por revisar",
  approved: "Lograda",
  repeat: "Con correcciones",
};
type Item = Awaited<ReturnType<typeof practiceQueue>>["pending"][number];

function Practices() {
  const load = useServerFn(practiceQueue);
  const [open, setOpen] = useState<Item | null>(null);
  const { data, error } = useQuery({ queryKey: ["practice-queue"], queryFn: () => load() });

  if (open) return <Review item={open} onClose={() => setOpen(null)} />;
  if (error) return <p className="text-destructive">{error.message}</p>;
  if (!data) return <p className="text-muted-foreground">Cargando…</p>;
  return (
    <div className="space-y-10">
      <List title="Por revisar" items={data.pending} onOpen={setOpen} />
      {data.reviewed.length > 0 && (
        <List title="Revisadas" items={data.reviewed} onOpen={setOpen} />
      )}
    </div>
  );
}

function List(props: { title: string; items: Item[]; onOpen: (i: Item) => void }) {
  return (
    <section>
      <h2 className="text-3xl">{props.title}</h2>
      <ul className="mt-4 divide-y divide-border border border-border bg-card">
        {props.items.length === 0 && (
          <li className="p-6 text-sm text-muted-foreground">No hay prácticas pendientes.</li>
        )}
        {props.items.map((i) => (
          <li key={i.id}>
            <button
              onClick={() => props.onOpen(i)}
              className="flex w-full flex-wrap items-center gap-x-6 gap-y-1 px-6 py-4 text-left hover:bg-muted"
            >
              <span className="min-w-0 flex-1 basis-48">
                <span className="block">{i.student}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{i.course}</span>
              </span>
              <span className="text-xs text-muted-foreground">
                {i.submittedAt && new Date(i.submittedAt).toLocaleDateString("es-CO")}
              </span>
              <span className="text-sm text-gold">
                {STATUS[i.status]}
                {i.score !== null && ` · ${i.score.toLocaleString("es-CO")}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Review({ item, onClose }: { item: Item; onClose: () => void }) {
  const load = useServerFn(practiceDetail);
  const { data, error } = useQuery({
    queryKey: ["practice", item.id],
    queryFn: () => load({ data: { id: item.id } }),
    // No se recarga mientras Lorena califica: cortaría el video.
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <div>
      <button
        onClick={onClose}
        className="text-xs uppercase tracking-[0.2em] text-muted-foreground"
      >
        ← Prácticas
      </button>
      <h2 className="mt-4 text-4xl">{item.student}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{item.course}</p>
      {error ? (
        <p className="mt-6 text-destructive">{error.message}</p>
      ) : data ? (
        <GradeForm item={item} detail={data} onClose={onClose} />
      ) : (
        <p className="mt-6 text-muted-foreground">Cargando…</p>
      )}
    </div>
  );
}

function GradeForm(props: {
  item: Item;
  detail: Awaited<ReturnType<typeof practiceDetail>>;
  onClose: () => void;
}) {
  const { detail } = props;
  const save = useServerFn(gradePractice);
  const qc = useQueryClient();
  const [levels, setLevels] = useState<Levels>(detail.levels);
  const [reasons, setReasons] = useState<string[]>(detail.reasons);
  const [didWell, setDidWell] = useState(detail.didWell);
  const [toImprove, setToImprove] = useState(detail.toImprove);
  const [busy, setBusy] = useState(false);

  const missing = CRITERIA.filter((c) => !levels[c.id]).length;
  const complete = isComplete(levels);
  const approved = isApproved(levels, reasons);
  const points = gradePoints(levels).toLocaleString("es-CO");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const outcome = approved
      ? "LOGRADA: la alumna verá tus comentarios"
      : "CON CORRECCIONES: la alumna podrá enviar otro video";
    if (!confirm(`${props.item.student}: ${points} puntos.\n${outcome}.\n\n¿Guardar?`)) return;
    setBusy(true);
    try {
      await save({
        data: {
          id: props.item.id,
          levels,
          reasons: reasons as (typeof REPEAT_REASONS)[number][],
          didWell,
          toImprove,
        },
      });
      toast.success("Resultado guardado. La alumna ya puede verlo.");
      await qc.invalidateQueries({ queryKey: ["practice-queue"] });
      props.onClose();
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_26rem]">
      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="aspect-video overflow-hidden bg-ink">
          <iframe
            src={detail.video}
            title={`Práctica de ${props.item.student}`}
            className="h-full w-full"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
        <ul className="divide-y divide-border border border-border bg-card text-sm">
          {detail.docs.map((d) => (
            <li key={d.label}>
              {d.url ? (
                <a
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted"
                >
                  <FileText className="h-4 w-4 shrink-0 text-gold" /> {d.label}
                </a>
              ) : (
                <span className="block px-5 py-3.5 text-destructive">No abre: {d.label}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Si el video dice que se está procesando, espera unos minutos y vuelve a entrar.
        </p>
      </div>

      <div className="space-y-6">
        {RUBRIC.map((r) => (
          <section key={r.phase} className="border border-border bg-card p-5">
            <h3 className="text-xl">
              {r.phase} · {r.criteria.reduce((s, c) => s + c.points, 0)} puntos
            </h3>
            {r.criteria.map((c) => (
              <fieldset key={c.id} className="mt-5">
                <legend className="text-sm">
                  {c.label} <span className="text-muted-foreground">({c.points})</span>
                </legend>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(Object.keys(LEVELS) as Level[]).map((level) => (
                    <label
                      key={level}
                      className={`cursor-pointer rounded-lg border px-1 py-2 text-center text-xs focus-within:ring-2 focus-within:ring-ring ${levels[c.id] === level ? "border-gold bg-accent font-medium" : "border-border"}`}
                    >
                      <input
                        type="radio"
                        name={c.id}
                        checked={levels[c.id] === level}
                        onChange={() => setLevels({ ...levels, [c.id]: level })}
                        className="sr-only"
                      />
                      {LEVEL_LABELS[level]}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </section>
        ))}

        <fieldset className="border border-border bg-card p-5">
          <legend className="sr-only">Correcciones de seguridad</legend>
          <h3 className="text-xl">Correcciones de seguridad</h3>
          <div className="mt-4 space-y-3">
            {REPEAT_REASONS.map((r) => (
              <label key={r} className="flex cursor-pointer items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={reasons.includes(r)}
                  onChange={(e) =>
                    setReasons(e.target.checked ? [...reasons, r] : reasons.filter((x) => x !== r))
                  }
                  className="mt-0.5 accent-[var(--gold)]"
                />
                {r}
              </label>
            ))}
          </div>
        </fieldset>

        <Note label="Lo que hizo muy bien" value={didWell} onChange={setDidWell} />
        <Note
          label="Lo que puede mejorar"
          value={toImprove}
          onChange={setToImprove}
          required={complete && !approved}
        />

        <div className="border border-gold/50 bg-card p-5">
          <p className="font-serif text-4xl">{points} / 100</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {complete
              ? approved
                ? "Práctica lograda. No afecta su certificado."
                : reasons.length
                  ? "Con correcciones de seguridad. Podrá enviar otro video."
                  : `Con correcciones: se da por lograda desde ${PASS_POINTS} puntos.`
              : missing === 1
                ? "Falta calificar 1 criterio."
                : `Faltan ${missing} criterios por calificar.`}
          </p>
          <button
            disabled={!complete || busy}
            className="mt-4 rounded-full bg-primary px-6 py-3 text-[11px] uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white disabled:opacity-60"
          >
            {busy ? "Guardando…" : "Guardar resultado"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Note(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm">
        {props.label}
        {props.required && <span className="text-muted-foreground"> (escríbelo para guiarla)</span>}
      </span>
      <textarea
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        required={props.required}
        maxLength={2000}
        rows={4}
        className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm"
      />
    </label>
  );
}
