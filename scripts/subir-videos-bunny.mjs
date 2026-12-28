// Sube a Bunny Stream los videos de un curso y escribe el SQL que los conecta con sus lecciones.
//   node --env-file=.env.local scripts/subir-videos-bunny.mjs supabase/cursos/limpieza-facial-metodo-piel.json "carpeta de los videos"
// Se puede repetir: los videos que ya están completos no se vuelven a subir.
import { existsSync, openAsBlob, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const library = process.env.BUNNY_STREAM_LIBRARY_ID;
const key = process.env.BUNNY_STREAM_API_KEY;
const [, , manifest, folder] = process.argv;
if (!manifest || !folder)
  throw new Error("Falta el archivo .json del curso o la carpeta de los videos");
if (!library || !key)
  throw new Error("Faltan BUNNY_STREAM_LIBRARY_ID y BUNNY_STREAM_API_KEY en .env.local");

const course = JSON.parse(readFileSync(manifest, "utf8"));
const missing = course.lessons.filter((l) => !existsSync(join(folder, l.file)));
if (missing.length) throw new Error(`No encuentro: ${missing.map((l) => l.file).join(", ")}`);

const base = process.env.BUNNY_STREAM_API_URL ?? "https://video.bunnycdn.com";
async function api(path, { method = "GET", json, body } = {}) {
  const res = await fetch(`${base}/library/${library}/${path}`, {
    method,
    headers: {
      AccessKey: key,
      Accept: "application/json",
      "Content-Type": json ? "application/json" : "application/octet-stream",
    },
    body: json ? JSON.stringify(json) : body,
  });
  if (!res.ok)
    throw new Error(`Bunny respondió ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const collections = await api(
  `collections?itemsPerPage=1000&search=${encodeURIComponent(course.title)}`,
);
const collection =
  collections.items.find((c) => c.name === course.title) ??
  (await api("collections", { method: "POST", json: { name: course.title } }));

const existing = new Map();
for (let page = 1; ; page++) {
  const { items } = await api(`videos?collection=${collection.guid}&itemsPerPage=100&page=${page}`);
  for (const v of items) existing.set(v.title, v);
  if (items.length < 100) break;
}

const done = [];
for (const lesson of course.lessons) {
  const title = `${String(lesson.position).padStart(2, "0")} · ${lesson.title}`;
  const label = `${lesson.position}/${course.lessons.length} ${lesson.title}`;
  let video = existing.get(title);
  // status 0 = creado pero sin archivo; 5 y 6 = falló.
  if (video?.status === 5 || video?.status === 6)
    throw new Error(`${label}: Bunny no pudo procesarlo. Bórralo en el panel y repite.`);
  if (!video || video.status === 0) {
    video ??= await api("videos", {
      method: "POST",
      json: { title, collectionId: collection.guid },
    });
    await api(`videos/${video.guid}`, {
      method: "PUT",
      body: await openAsBlob(join(folder, lesson.file)),
    });
    console.log(`subido    ${label}`);
  } else console.log(`ya estaba ${label}`);
  done.push(
    `  (${lesson.position}, 'https://player.mediadelivery.net/embed/${library}/${video.guid}')`,
  );
}

const out = manifest.replace(/\.json$/, "-videos.sql");
writeFileSync(
  out,
  `-- Conecta los videos de Bunny con las lecciones. Ejecutar en Supabase -> SQL Editor.
update public.lessons l set video_url = v.url
from public.courses c, (values
${done.join(",\n")}
) as v(position, url)
where c.slug = '${course.slug}' and l.course_id = c.id and l.position = v.position;
`,
);
console.log(`\nListo: ${done.length} videos. Ahora ejecuta ${out} en Supabase.`);
