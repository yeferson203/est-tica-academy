import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { scorePercent } from "./courses";
import { toEmbedUrl } from "./video";

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ courseId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: course, error } = await context.supabase
      .from("courses")
      .select("id,title,price_cop,published,slug")
      .eq("id", data.courseId)
      .maybeSingle();
    if (error || !course || !course.published) throw new Error("Curso no disponible");

    // Never charge twice for a course the student already owns.
    const { data: owned, error: ownedError } = await context.supabase.rpc("is_enrolled", {
      _course_id: course.id,
    });
    if (ownedError) throw new Error("No pudimos revisar tu inscripción. Intenta de nuevo.");
    if (owned) return { hasAccess: true as const, url: null };

    if (course.price_cop <= 0) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: enrollError } = await supabaseAdmin
        .from("enrollments")
        .upsert(
          { user_id: context.userId, course_id: course.id, amount: 0 },
          { onConflict: "user_id,course_id", ignoreDuplicates: true },
        );
      if (enrollError) throw new Error("No se pudo completar la inscripción");
      return { hasAccess: true as const, url: null };
    }

    const { createPreference } = await import("./mercadopago.server");
    const url = await createPreference({
      courseId: course.id,
      title: course.title,
      price: course.price_cop,
      userId: context.userId,
      courseSlug: course.slug,
      // Taken from the request itself so the return and notification URLs cannot be forged.
      origin: new URL(getRequest().url).origin,
    });
    return { hasAccess: false as const, url };
  });

export const confirmPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ paymentId: z.string().regex(/^\d{1,30}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { verifyAndEnroll } = await import("./mercadopago.server");
    const r = await verifyAndEnroll(data.paymentId, context.userId);
    if (r.status === "invalid") return { status: "error", courseId: null };
    return { status: r.status, courseId: "courseId" in r ? r.courseId : null };
  });

/** Enlace para reproducir el video de una lección; solo lo recibe quien tiene acceso al curso. */
export const lessonVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ lessonId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // Se consulta con la sesión de la alumna: la base de datos decide si puede leer la lección.
    const { data: lesson, error } = await context.supabase
      .from("lessons")
      .select("video_url")
      .eq("id", data.lessonId)
      .maybeSingle();
    if (error) throw new Error("No pudimos cargar el video. Intenta de nuevo.");
    const url = toEmbedUrl(lesson?.video_url);
    if (!url) return { url: null };
    const { signVideoUrl } = await import("./bunny.server");
    return { url: signVideoUrl(url) };
  });

export const submitQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        courseId: z.string().uuid(),
        answers: z.record(z.string().uuid(), z.number().int().min(0).max(20)),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: enrolled } = await context.supabase.rpc("is_enrolled", {
      _course_id: data.courseId,
    });
    if (!enrolled) throw new Error("No estás inscrita en este curso");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: qs }, { data: course }] = await Promise.all([
      supabaseAdmin
        .from("quiz_questions")
        .select("id,correct_index")
        .eq("course_id", data.courseId),
      supabaseAdmin.from("courses").select("pass_score").eq("id", data.courseId).single(),
    ]);
    const total = qs?.length ?? 0;
    const correct = (qs ?? []).filter((q) => data.answers[q.id] === q.correct_index).length;
    if (total === 0) throw new Error("El examen de este curso aún no está disponible");
    const score = scorePercent(correct, total);
    const passed = score >= (course?.pass_score ?? 70);
    const { error } = await supabaseAdmin
      .from("quiz_attempts")
      .insert({ user_id: context.userId, course_id: data.courseId, score, passed });
    if (error) throw new Error("No se pudo guardar el resultado. Intenta de nuevo.");
    return { score, passed, correct, total };
  });

export const issueCertificate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({ courseId: z.string().uuid(), fullName: z.string().trim().min(3).max(120) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const uid = context.userId;
    const { data: existing } = await supabaseAdmin
      .from("certificates")
      .select("id")
      .eq("user_id", uid)
      .eq("course_id", data.courseId)
      .maybeSingle();
    if (existing) return { id: existing.id };

    const { assertCourseCompleted } = await import("./completion.server");
    const { course, score } = await assertCourseCompleted(context.supabase, uid, data.courseId);
    if (course.requires_practice) {
      const { data: practice } = await supabaseAdmin
        .from("practice_submissions")
        .select("id")
        .eq("user_id", uid)
        .eq("course_id", data.courseId)
        .eq("status", "approved")
        .maybeSingle();
      if (!practice) throw new Error("Tu práctica aún no está aprobada");
    }

    await supabaseAdmin.from("profiles").update({ full_name: data.fullName }).eq("id", uid);
    const { data: cert, error } = await supabaseAdmin
      .from("certificates")
      .insert({
        user_id: uid,
        course_id: data.courseId,
        full_name: data.fullName,
        course_title: course.title,
        score,
      })
      .select("id")
      .single();
    if (error) throw new Error("No se pudo emitir el certificado");
    return { id: cert.id };
  });
