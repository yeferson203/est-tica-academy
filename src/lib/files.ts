import type { Database } from "@/integrations/supabase/types";

export type CourseFile = Pick<
  Database["public"]["Tables"]["course_files"]["Row"],
  "id" | "section" | "title" | "path" | "size_bytes"
>;

export function fileExtension(path: string) {
  return path.split(".").pop()!.toLowerCase();
}

export function formatSize(bytes: number) {
  if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
  return `${(bytes / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 })} MB`;
}

/** Agrupa por sección respetando el orden en que llegan los documentos. */
export function groupBySection(files: CourseFile[]) {
  const groups = new Map<string, CourseFile[]>();
  for (const f of files) groups.set(f.section, [...(groups.get(f.section) ?? []), f]);
  return [...groups].map(([section, list]) => ({ section, files: list }));
}
