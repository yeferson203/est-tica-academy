import { useState } from "react";
import { toast } from "sonner";
import { Download, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fileExtension, formatSize, groupBySection, type CourseFile } from "@/lib/files";

const BUCKET = "material";

function FileRow({ file, onOpen }: { file: CourseFile; onOpen: (html: string) => void }) {
  const [busy, setBusy] = useState(false);
  const ext = fileExtension(file.path);
  const interactive = ext === "html";

  async function open() {
    setBusy(true);
    try {
      const storage = supabase.storage.from(BUCKET);
      if (interactive) {
        const { data, error } = await storage.download(file.path);
        if (error) throw error;
        // Se lee como UTF-8 siempre: el almacenamiento no informa el tipo de letra del archivo.
        onOpen(new TextDecoder("utf-8").decode(await data.arrayBuffer()));
      } else {
        const { data, error } = await storage.createSignedUrl(file.path, 300, {
          download: `${file.title.replace(/[\\/:*?"<>|]+/g, " -")}.${ext}`,
        });
        if (error) throw error;
        window.location.assign(data.signedUrl);
      }
    } catch (error) {
      console.error("Could not open course file:", error);
      toast.error("No pudimos abrir el documento. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li>
      <button
        onClick={open}
        disabled={busy}
        className="flex w-full items-center gap-4 border border-border bg-card px-5 py-4 text-left transition hover:border-gold disabled:opacity-60"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm">{file.title}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {interactive
              ? "Actividad interactiva"
              : `${ext === "xlsx" ? "Excel" : ext.toUpperCase()} · ${formatSize(file.size_bytes)}`}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-xs text-gold">
          {interactive ? <Play className="h-4 w-4" /> : <Download className="h-4 w-4" />}
          {busy ? "Abriendo…" : interactive ? "Comenzar" : "Descargar"}
        </span>
      </button>
    </li>
  );
}

export function FileList({ files }: { files: CourseFile[] }) {
  const [activity, setActivity] = useState<string | null>(null);
  return (
    <>
      <ul className="space-y-2">
        {files.map((f) => (
          <FileRow key={f.id} file={f} onOpen={setActivity} />
        ))}
      </ul>
      {activity && (
        // Aislada: la actividad no puede leer la sesión de la alumna.
        <iframe
          srcDoc={activity}
          title="Actividad interactiva"
          sandbox="allow-scripts"
          className="mt-4 h-[85vh] w-full border border-border bg-card"
        />
      )}
    </>
  );
}

/** Todo el material del curso, ordenado por módulo. */
export function CourseLibrary({ files }: { files: CourseFile[] }) {
  return (
    <div>
      <p className="eyebrow">Para descargar</p>
      <h1 className="mt-3 text-4xl">Biblioteca de material</h1>
      <p className="mt-3 text-muted-foreground">
        Aquí están todos los documentos del curso. También los encuentras debajo del video que los
        usa.
      </p>
      <div className="mt-8 space-y-3">
        {groupBySection(files).map((group, i) => (
          <details key={group.section} open={i === 0} className="border border-border bg-card/50">
            <summary className="cursor-pointer px-5 py-4 text-sm font-medium">
              {group.section}
              <span className="ml-2 font-normal text-muted-foreground">
                {group.files.length} {group.files.length === 1 ? "documento" : "documentos"}
              </span>
            </summary>
            <div className="px-5 pb-5">
              <FileList files={group.files} />
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
