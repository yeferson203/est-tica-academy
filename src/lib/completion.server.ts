import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

/**
 * Comprueba que la alumna terminó las lecciones. Es lo que abre la práctica final.
 * `db` lleva la sesión de la alumna.
 */
export async function assertLessonsDone(
  db: SupabaseClient<Database>,
  userId: string,
  courseId: string,
) {
  const [{ data: access }, { data: course }, { count: lessonCount }, { count: doneCount }] =
    await Promise.all([
      db.rpc("course_access", { _course_id: courseId }),
      supabaseAdmin
        .from("courses")
        .select("title,requires_practice")
        .eq("id", courseId)
        .maybeSingle(),
      supabaseAdmin
        .from("lessons")
        .select("id", { count: "exact", head: true })
        .eq("course_id", courseId),
      supabaseAdmin
        .from("lesson_progress")
        .select("lesson_id", { count: "exact", head: true })
        .eq("course_id", courseId)
        .eq("user_id", userId),
    ]);
  if (access === "review") throw new Error("En modo revisión no está disponible");
  if (access !== "student") throw new Error("No estás inscrita en este curso");
  if (!course) throw new Error("Curso no disponible");
  if (!lessonCount) throw new Error("Este curso aún no tiene lecciones");
  if ((doneCount ?? 0) < lessonCount) throw new Error("Completa todas las lecciones primero");
  return { course };
}

/** Lo que pide el certificado: lecciones completas y examen aprobado. Cuenta la mejor nota. */
export async function assertCourseCompleted(
  db: SupabaseClient<Database>,
  userId: string,
  courseId: string,
) {
  const { course } = await assertLessonsDone(db, userId, courseId);
  const { data: best } = await supabaseAdmin
    .from("quiz_attempts")
    .select("score")
    .eq("course_id", courseId)
    .eq("user_id", userId)
    .eq("passed", true)
    .order("score", { ascending: false })
    .limit(1);
  if (!best?.length) throw new Error("Debes aprobar el examen final");
  return { course, score: best[0]!.score };
}
