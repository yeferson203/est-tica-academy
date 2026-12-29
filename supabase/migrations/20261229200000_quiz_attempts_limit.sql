-- Examen con 3 intentos: cada intento lleva su número y no se puede repetir, ni enviando dos
-- veces a la vez. Ejecutar en Supabase -> SQL Editor ANTES de publicar la web que lo usa.
begin;
alter table public.quiz_attempts add column if not exists attempt integer;
update public.quiz_attempts q set attempt = n.n
from (
  select id, row_number() over (partition by user_id, course_id order by created_at, id) as n
  from public.quiz_attempts
) n
where n.id = q.id and q.attempt is null;
create unique index if not exists quiz_attempts_number
  on public.quiz_attempts (user_id, course_id, attempt);
comment on column public.courses.requires_practice is
  'La alumna debe enviar su práctica para sacar el certificado. No espera aprobación: es seguimiento.';
commit;
