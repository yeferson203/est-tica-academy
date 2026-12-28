-- Endurecimiento de seguridad. Ejecutar en Supabase -> SQL Editor ANTES de publicar
-- la versión de la academia que consulta los certificados con get_certificate().
begin;

-- 1. Certificados: antes cualquiera podía descargar la lista completa con nombres.
--    Ahora solo se ve uno a la vez, y solo si se conoce su enlace.
drop policy if exists "certificates verifiable" on public.certificates;
drop policy if exists "own certificates" on public.certificates;
create policy "own certificates" on public.certificates for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
revoke select on public.certificates from anon;

create or replace function public.get_certificate(_id uuid)
returns table (code text, full_name text, course_title text, issued_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select c.code, c.full_name, c.course_title, c.issued_at
  from public.certificates c
  where c.id = _id
$$;
revoke all on function public.get_certificate(uuid) from public;
grant execute on function public.get_certificate(uuid) to anon, authenticated;

-- 2. Progreso: la lección marcada debe pertenecer al curso indicado.
drop policy if exists "own progress insert" on public.lesson_progress;
create policy "own progress insert" on public.lesson_progress for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_enrolled(course_id)
    and exists (
      select 1 from public.lessons l
      where l.id = lesson_progress.lesson_id and l.course_id = lesson_progress.course_id
    )
  );

-- 3. Borrar un curso ya no puede arrastrar las compras ni los certificados.
alter table public.enrollments drop constraint if exists enrollments_course_id_fkey;
alter table public.enrollments add constraint enrollments_course_id_fkey
  foreign key (course_id) references public.courses(id) on delete restrict;
alter table public.certificates drop constraint if exists certificates_course_id_fkey;
alter table public.certificates add constraint certificates_course_id_fkey
  foreign key (course_id) references public.courses(id) on delete restrict;

commit;
