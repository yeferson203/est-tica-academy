import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Circle, Upload } from "lucide-react";
import * as tus from "tus-js-client";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { PRACTICE_DOCS } from "@/lib/practice";
import { sendPractice, startPractice } from "@/lib/practice.functions";

export type Practice = Database["public"]["Tables"]["practice_submissions"]["Row"];

const BUCKET = "entregas";
const MB = 1024 * 1024;
const primary =
  "rounded-full bg-primary px-7 py-3.5 text-xs uppercase tracking-[0.12em] text-primary-foreground transition hover:bg-gold hover:text-white disabled:opacity-60";

// Qué archivo se estaba subiendo desde este navegador, para poder retomarlo.
const EMPTY = "sin-video";
const videoKey = (videoId: string) => `practica-video:${videoId}`;
const readRecord = (videoId: string) => localStorage.getItem(videoKey(videoId));
const saveRecord = (videoId: string, value: string) =>
  localStorage.setItem(videoKey(videoId), value);
const fileMark = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;
const DONE = "listo:";

export function PracticePanel(props: {
  courseId: string;
  userId: string;
  /** De la más nueva a la más antigua. */
  submissions: Practice[];
  unlocked: boolean;
  reviewing: boolean;
  onChange: () => void;
  onCertificate: () => void;
}) {
  const latest = props.submissions[0];
  const lastResult = props.submissions.find((s) => s.status === "repeat");

  if (latest?.status === "sent")
    return (
      <div className="border border-border bg-card p-8 text-center md:p-10">
        <CheckCircle2 className="mx-auto h-10 w-10 text-gold" />
        <h1 className="mt-4 text-4xl">Práctica enviada</h1>
        <p className="mt-3 text-muted-foreground">
          La enviaste el {new Date(latest.submitted_at!).toLocaleDateString("es-CO")}. Lorena la
          revisará y aquí mismo verás sus correcciones. No necesitas esperarla para sacar tu
          certificado.
        </p>
      </div>
    );

  if (latest?.status === "approved")
    return (
      <div className="border border-border bg-card p-8 md:p-10">
        <p className="eyebrow">Práctica lograda · {formatScore(latest.score)} de 100 puntos</p>
        <h1 className="mt-3 text-4xl">¡Felicitaciones!</h1>
        <Feedback practice={latest} />
        <button onClick={props.onCertificate} className={`${primary} mt-8`}>
          Ir a examen y certificado
        </button>
      </div>
    );

  return (
    <div>
      <p className="eyebrow">Práctica final · Seguimiento de Lorena</p>
      <h1 className="mt-3 text-4xl">Tu práctica final</h1>
      <p className="mt-4 leading-relaxed text-muted-foreground">
        Graba el protocolo completo en una modelo real, mayor de edad y sin contraindicaciones.
        Lorena te dirá qué hiciste bien y qué puedes mejorar. Debes enviarla para sacar tu
        certificado, pero no tienes que esperar su revisión.
      </p>

      {lastResult && (
        <div className="mt-8 border border-gold/50 bg-card p-6">
          <p className="eyebrow">Correcciones de Lorena · {formatScore(lastResult.score)} de 100</p>
          <h2 className="mt-2 text-2xl">Corrige estos puntos y, si quieres, envía otro video</h2>
          <Feedback practice={lastResult} />
        </div>
      )}

      {props.reviewing || !props.unlocked ? (
        <div className="mt-8 border border-border bg-card p-6">
          <h2 className="text-2xl">Lo que vas a enviar</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">
            <li>Video del protocolo completo</li>
            {PRACTICE_DOCS.map((d) => (
              <li key={d.id}>{d.label}</li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted-foreground">
            {props.reviewing
              ? "Aquí la alumna sube su video y sus documentos. En modo revisión no se puede enviar."
              : "La entrega se abre cuando completes todas las lecciones."}
          </p>
        </div>
      ) : (
        <PracticeForm
          courseId={props.courseId}
          userId={props.userId}
          draft={latest?.status === "draft" ? latest : undefined}
          onChange={props.onChange}
        />
      )}
    </div>
  );
}

function formatScore(score: number | null) {
  return (score ?? 0).toLocaleString("es-CO");
}

function Feedback({ practice }: { practice: Practice }) {
  return (
    <div className="mt-4 space-y-4 text-sm leading-relaxed">
      {practice.reasons.length > 0 && (
        <div>
          <p className="font-medium">Para cuidar a tu clienta, corrige primero</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {practice.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      {practice.did_well && (
        <div>
          <p className="font-medium">Lo que hiciste muy bien</p>
          <p className="mt-1 whitespace-pre-line text-muted-foreground">{practice.did_well}</p>
        </div>
      )}
      {practice.to_improve && (
        <div>
          <p className="font-medium">Lo que puedes mejorar</p>
          <p className="mt-1 whitespace-pre-line text-muted-foreground">{practice.to_improve}</p>
        </div>
      )}
    </div>
  );
}

function PracticeForm(props: {
  courseId: string;
  userId: string;
  draft?: Practice | undefined;
  onChange: () => void;
}) {
  const start = useServerFn(startPractice);
  const send = useServerFn(sendPractice);
  const [progress, setProgress] = useState<number | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const upload = useRef<tus.Upload | null>(null);
  const draft = props.draft;

  const { data: docs, refetch: refetchDocs } = useQuery({
    queryKey: ["practice-docs", draft?.id],
    enabled: !!draft,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .list(`${props.userId}/${draft!.id}`);
      if (error) throw error;
      return data.map((f) => f.name);
    },
  });

  // Al salir de la pantalla la subida se detiene; al volver a elegir el mismo video, continúa.
  useEffect(() => () => void upload.current?.abort(), []);
  const uploading = progress !== null;
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  const record = draft ? readRecord(draft.video_id) : null;
  const videoName = record?.startsWith(DONE) ? record.slice(DONE.length).split("|")[0] : null;
  const pausedName =
    record && record !== EMPTY && !videoName && !uploading ? record.split("|")[0] : null;

  async function pickVideo(file: File) {
    if (!file.type.startsWith("video/")) {
      toast.error("Ese archivo no es un video");
      return;
    }
    setVideoError(null);
    setProgress(0);
    const mark = fileMark(file);
    try {
      const known = draft ? readRecord(draft.video_id) : EMPTY;
      const permit = await start({
        data: { courseId: props.courseId, newVideo: known !== EMPTY && known !== mark },
      });
      saveRecord(permit.videoId, mark);
      if (!draft) props.onChange();
      const task = new tus.Upload(file, {
        endpoint: permit.endpoint,
        headers: permit.headers,
        retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
        metadata: { filetype: file.type, title: "Práctica" },
        fingerprint: async () => `practica-tus:${permit.videoId}`,
        removeFingerprintOnSuccess: true,
        onProgress: (sent, total) => setProgress(Math.floor((sent / total) * 100)),
        onError: (e) => {
          console.error("[Práctica] Falló la subida:", e);
          setProgress(null);
          setVideoError("Se cortó la subida. Vuelve a elegir el mismo video y sigue donde iba.");
        },
        onSuccess: () => {
          saveRecord(permit.videoId, DONE + mark);
          setProgress(null);
          toast.success("Tu video ya se subió");
          props.onChange();
        },
      });
      upload.current = task;
      const previous = await task.findPreviousUploads();
      if (previous[0]) task.resumeFromPreviousUpload(previous[0]);
      task.start();
    } catch (e) {
      setProgress(null);
      setVideoError((e as Error).message);
    }
  }

  async function pickDoc(docId: string, file: File) {
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Sube un PDF o una foto JPG o PNG");
      return;
    }
    if (file.size > 10 * MB) {
      toast.error("El archivo pesa más de 10 MB");
      return;
    }
    setUploadingDoc(docId);
    try {
      let id = draft?.id;
      if (!id) {
        const permit = await start({ data: { courseId: props.courseId, newVideo: false } });
        id = permit.id;
        if (!permit.resumed) saveRecord(permit.videoId, EMPTY);
      }
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(`${props.userId}/${id}/${docId}`, file, { upsert: true, contentType: file.type });
      if (error) throw new Error("No se pudo subir el documento. Intenta de nuevo.");
      if (draft) await refetchDocs();
      else props.onChange();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploadingDoc(null);
    }
  }

  async function submit() {
    if (!draft) return;
    setSending(true);
    try {
      await send({ data: { id: draft.id, consent: true } });
      localStorage.removeItem(videoKey(draft.video_id));
      toast.success("¡Práctica enviada!");
      props.onChange();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  const docsReady = PRACTICE_DOCS.every((d) => docs?.includes(d.id));
  const ready = !!videoName && docsReady && !uploading && !uploadingDoc;

  return (
    <div className="mt-8 space-y-6">
      <div className="border border-border bg-card p-6">
        <Row
          done={!!videoName && !uploading}
          title="Video del protocolo completo"
          note={
            uploading
              ? `Subiendo… ${progress} %`
              : (videoError ??
                (videoName
                  ? videoName
                  : pausedName
                    ? `Quedó a medias: ${pausedName}. Elige el mismo video para continuar.`
                    : "Un solo archivo. Usa wifi: puede tardar varios minutos."))
          }
          alert={!!videoError}
          accept="video/*"
          disabled={uploading || sending}
          label={videoName ? "Cambiar" : pausedName || videoError ? "Continuar" : "Elegir video"}
          onPick={pickVideo}
        />
        {uploading && (
          <>
            <div
              role="progressbar"
              aria-label="Avance de la subida"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Deja esta página abierta hasta que termine. Mientras tanto puedes subir los
              documentos.
            </p>
          </>
        )}
      </div>

      <div className="divide-y divide-border border border-border bg-card px-6">
        {PRACTICE_DOCS.map((d) => {
          const done = docs?.includes(d.id) ?? false;
          return (
            <div key={d.id} className="py-5">
              <Row
                done={done}
                title={d.label}
                note={
                  uploadingDoc === d.id
                    ? "Subiendo…"
                    : done
                      ? "Recibido"
                      : "PDF o foto, máximo 10 MB"
                }
                accept="application/pdf,image/jpeg,image/png"
                disabled={!!uploadingDoc || sending || (uploading && !draft)}
                label={done ? "Cambiar" : "Elegir archivo"}
                onPick={(f) => pickDoc(d.id, f)}
              />
            </div>
          );
        })}
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 accent-[var(--gold)]"
        />
        <span>
          Mi modelo es mayor de edad y firmó la autorización. Sabe que la academia recibirá este
          video y estos documentos solo para revisar mi práctica.
        </span>
      </label>

      <div>
        <button onClick={submit} disabled={!ready || !consent || sending} className={primary}>
          {sending ? "Enviando…" : "Enviar mi práctica"}
        </button>
        <p className="mt-3 text-xs text-muted-foreground">
          Míralo completo antes de enviarlo: después ya no podrás cambiarlo.
        </p>
      </div>
    </div>
  );
}

function Row(props: {
  done: boolean;
  title: string;
  note: string;
  alert?: boolean;
  accept: string;
  disabled: boolean;
  label: string;
  onPick: (file: File) => void;
}) {
  const Icon = props.done ? CheckCircle2 : Circle;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Icon className={`h-5 w-5 shrink-0 ${props.done ? "text-gold" : "text-muted-foreground"}`} />
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium">{props.title}</p>
        <p
          role={props.alert ? "alert" : undefined}
          className={`mt-1 break-words text-sm ${props.alert ? "text-destructive" : "text-muted-foreground"}`}
        >
          {props.note}
        </p>
      </div>
      <label
        className={`inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-[11px] uppercase tracking-[0.12em] focus-within:ring-2 focus-within:ring-ring ${props.disabled ? "opacity-50" : "cursor-pointer hover:bg-accent"}`}
      >
        <Upload className="h-4 w-4 text-gold" /> {props.label}
        <input
          type="file"
          aria-label={`${props.label}: ${props.title}`}
          accept={props.accept}
          disabled={props.disabled}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) props.onPick(file);
          }}
        />
      </label>
    </div>
  );
}
