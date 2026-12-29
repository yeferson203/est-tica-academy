import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  CRITERIA,
  gradePoints,
  isApproved,
  PRACTICE_DOCS,
  REPEAT_REASONS,
  type Levels,
} from "./practice";

const BUCKET = "entregas";
const byId = z.object({ id: z.string().uuid() });

async function assertGrader(db: SupabaseClient<Database>, userId: string) {
  const { data, error } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("No tienes permiso para calificar");
}

/** Abre (o retoma) el borrador de la alumna y le da permiso para subir su video. */
export const startPractice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ courseId: z.string().uuid(), newVideo: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { assertCourseCompleted } = await import("./completion.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bunny = await import("./bunny.server");
    const { course } = await assertCourseCompleted(context.supabase, context.userId, data.courseId);
    if (!course.requires_practice) throw new Error("Este curso no pide práctica");

    const { data: open, error } = await supabaseAdmin
      .from("practice_submissions")
      .select("id,status,video_id")
      .eq("user_id", context.userId)
      .eq("course_id", data.courseId)
      .neq("status", "repeat")
      .maybeSingle();
    if (error) throw new Error("No pudimos abrir tu entrega. Intenta de nuevo.");
    if (open && open.status !== "draft") throw new Error("Tu práctica ya fue enviada");

    if (open && !data.newVideo)
      return { id: open.id, resumed: true, videoId: open.video_id, ...sign(open.video_id) };

    // El título no lleva el nombre de la alumna ni el de la modelo.
    const videoId = await bunny.createStreamVideo(`Práctica ${new Date().toISOString()}`);
    const saved = open
      ? await supabaseAdmin
          .from("practice_submissions")
          .update({ video_id: videoId })
          .eq("id", open.id)
          .eq("status", "draft")
          .select("id")
          .single()
      : await supabaseAdmin
          .from("practice_submissions")
          .insert({ user_id: context.userId, course_id: data.courseId, video_id: videoId })
          .select("id")
          .single();
    // El video que ya no se usa se borra; si falla, no se le daña la entrega a la alumna.
    const unused = saved.error ? videoId : open?.video_id;
    if (unused)
      await bunny
        .deleteStreamVideo(unused)
        .catch((e) => console.error("[Bunny] No se borró el video sin uso:", e));
    if (saved.error) throw new Error("No pudimos abrir tu entrega. Intenta de nuevo.");
    return { id: saved.data.id, resumed: false, videoId, ...sign(videoId) };

    function sign(id: string) {
      return bunny.signVideoUpload(id);
    }
  });

export const sendPractice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => byId.extend({ consent: z.literal(true) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { streamVideoReceived } = await import("./bunny.server");
    const { data: draft } = await supabaseAdmin
      .from("practice_submissions")
      .select("id,video_id")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .eq("status", "draft")
      .maybeSingle();
    if (!draft) throw new Error("Tu práctica ya fue enviada");

    const { data: files } = await supabaseAdmin.storage
      .from(BUCKET)
      .list(`${context.userId}/${draft.id}`);
    const missing = PRACTICE_DOCS.filter((d) => !files?.some((f) => f.name === d.id));
    if (missing.length) throw new Error(`Falta: ${missing.map((d) => d.label).join(", ")}`);

    // Bunny tarda unos segundos en registrar un archivo recién subido.
    let received = false;
    for (let i = 0; i < 4 && !received; i++) {
      if (i) await new Promise((r) => setTimeout(r, 1500));
      received = await streamVideoReceived(draft.video_id).catch(() => false);
    }
    if (!received) throw new Error("Tu video aún no termina de llegar. Intenta en un minuto.");

    const { error } = await supabaseAdmin
      .from("practice_submissions")
      .update({ status: "sent", submitted_at: new Date().toISOString() })
      .eq("id", draft.id)
      .eq("status", "draft");
    if (error) throw new Error("No se pudo enviar. Intenta de nuevo.");
    return { ok: true };
  });

/** Entregas para calificar: primero las pendientes, de la más antigua a la más nueva. */
export const practiceQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertGrader(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("practice_submissions")
      .select("id,user_id,status,score,submitted_at,courses(title)")
      .neq("status", "draft")
      .order("submitted_at");
    if (error) throw new Error("No pudimos cargar las prácticas");
    const { data: people } = await supabaseAdmin
      .from("profiles")
      .select("id,full_name")
      .in("id", [...new Set(rows.map((r) => r.user_id))]);
    const list = rows.map((r) => ({
      id: r.id,
      status: r.status,
      score: r.score,
      submittedAt: r.submitted_at,
      course: r.courses?.title ?? "",
      student: people?.find((p) => p.id === r.user_id)?.full_name || "Alumna sin nombre",
    }));
    return {
      pending: list.filter((r) => r.status === "sent"),
      reviewed: list.filter((r) => r.status !== "sent").reverse(),
    };
  });

export const practiceDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => byId.parse(d))
  .handler(async ({ data, context }) => {
    await assertGrader(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { signVideoUrl, streamEmbedUrl } = await import("./bunny.server");
    const { data: row } = await supabaseAdmin
      .from("practice_submissions")
      .select("*")
      .eq("id", data.id)
      .neq("status", "draft")
      .maybeSingle();
    if (!row) throw new Error("No encontramos esa práctica");
    const { data: signed } = await supabaseAdmin.storage.from(BUCKET).createSignedUrls(
      PRACTICE_DOCS.map((d) => `${row.user_id}/${row.id}/${d.id}`),
      60 * 60,
    );
    return {
      video: signVideoUrl(streamEmbedUrl(row.video_id)),
      docs: PRACTICE_DOCS.map((d, i) => ({ label: d.label, url: signed?.[i]?.signedUrl ?? null })),
      levels: (row.levels ?? {}) as Levels,
      reasons: row.reasons,
      didWell: row.did_well ?? "",
      toImprove: row.to_improve ?? "",
    };
  });

export const gradePractice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    byId
      .extend({
        levels: z.record(
          z.enum(CRITERIA.map((c) => c.id) as [string, ...string[]]),
          z.enum(["done", "partial", "missing"]),
        ),
        reasons: z.array(z.enum(REPEAT_REASONS)),
        didWell: z.string().trim().max(2000),
        toImprove: z.string().trim().max(2000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertGrader(context.supabase, context.userId);
    const levels = data.levels as Levels;
    if (CRITERIA.some((c) => !levels[c.id])) throw new Error("Falta calificar algún criterio");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("practice_submissions")
      .select("user_id,course_id")
      .eq("id", data.id)
      .neq("status", "draft")
      .maybeSingle();
    if (!row) throw new Error("No encontramos esa práctica");
    if (row.user_id === context.userId) throw new Error("No puedes calificar tu propia práctica");
    const { data: cert } = await supabaseAdmin
      .from("certificates")
      .select("id")
      .eq("user_id", row.user_id)
      .eq("course_id", row.course_id)
      .maybeSingle();
    if (cert)
      throw new Error("La alumna ya tiene su certificado: el resultado no se puede cambiar");

    const approved = isApproved(levels, data.reasons);
    const score = gradePoints(levels);
    const { error } = await supabaseAdmin
      .from("practice_submissions")
      .update({
        status: approved ? "approved" : "repeat",
        levels,
        reasons: data.reasons,
        score,
        did_well: data.didWell || null,
        to_improve: data.toImprove || null,
        reviewed_by: context.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (error)
      throw new Error(
        error.code === "23505"
          ? "La alumna ya empezó otra entrega: califica la nueva"
          : "No se pudo guardar el resultado. Intenta de nuevo.",
      );
    return { approved, score };
  });
