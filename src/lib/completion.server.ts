import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

/**
 * Comprueba que la alumna terminó las lecciones y aprobó el examen. Lo exigen tanto la entrega
 * de la práctica como el certificado. `db` lleva la sesión de la alumna.
 */
export async function assertCourseCompleted(
  db: SupabaseClient<Database>,
  userId: string,
  courseId: string,
) {
  const [
    { data: access },
    { data: course },
    { count: lessonCount },
    { count: doneCount },
    { data: best },
  ] = await Promise.all([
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
    supabaseAdmin
      .from("quiz_attempts")
      .select("score")
      .eq("course_id", courseId)
      .eq("user_id", userId)
      .eq("passed", true)
      .order("score", { ascending: false })
      .limit(1),
  ]);
  if (access === "review") throw new Error("En modo revisión no se emiten certificados");
  if (access !== "student") throw new Error("No estás inscrita en este curso");
  if (!course) throw new Error("Curso no disponible");
  if (!lessonCount) throw new Error("Este curso aún no tiene lecciones");
  if ((doneCount ?? 0) < lessonCount) throw new Error("Completa todas las lecciones primero");
  if (!best?.length) throw new Error("Debes aprobar el examen final");
  return { course, score: best[0]!.score };
}
