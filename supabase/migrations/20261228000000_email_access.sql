-- Acceso por correo: el administrador escribe un correo y, cuando esa persona inicia
-- sesión con él, entra sin comprar. Ejecutar en Supabase -> SQL Editor.
-- Es compatible con la versión de la web que ya está publicada.
begin;

alter table public.lessons add column if not exists module text;

-- course_id vacío = persona revisora: ve todos los cursos, incluidos los borradores,
-- pero no puede editar nada ni ver los datos de las alumnas.
create table if not exists public.course_access_grants (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(btrim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  course_id uuid references public.courses(id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists course_access_grants_unique on public.course_access_grants
  (email, coalesce(course_id, '00000000-0000-0000-0000-000000000000'::uuid));
grant select, insert, delete on public.course_access_grants to authenticated;
grant all on public.course_access_grants to service_role;
alter table public.course_access_grants enable row level security;
drop policy if exists "admin manages access" on public.course_access_grants;
create policy "admin manages access" on public.course_access_grants for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Única regla de acceso a un curso:
--   'student' = lo compró o la invitaron a ese curso (puede recibir certificado)
--   'review'  = administrador o revisora
--   vacío     = sin acceso
-- Solo cuentan los correos confirmados: nadie entra escribiendo el correo de otra persona.
create or replace function public.course_access(_course_id uuid)
returns text language sql stable security definer set search_path = public
as $$
  with invited as (
    select g.course_id
    from public.course_access_grants g
    join auth.users u on lower(btrim(u.email)) = g.email
    where u.id = auth.uid() and u.email_confirmed_at is not null
  )
  select case
    when exists (select 1 from public.enrollments e where e.course_id = _course_id and e.user_id = auth.uid())
      or exists (select 1 from invited i where i.course_id = _course_id) then 'student'
    when public.has_role(auth.uid(), 'admin')
      or exists (select 1 from invited i where i.course_id is null) then 'review'
  end
$$;
grant execute on function public.course_access(uuid) to anon, authenticated;

create or replace function public.is_enrolled(_course_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select public.course_access(_course_id) is not null $$;

create or replace function public.my_courses()
returns table (course_id uuid, access text)
language sql stable security definer set search_path = public
as $$
  select a.id, a.access
  from (select c.id, c.created_at, public.course_access(c.id) as access from public.courses c) a
  where a.access is not null
  order by a.created_at
$$;
revoke all on function public.my_courses() from public;
grant execute on function public.my_courses() to authenticated;

-- Lista para el panel, con aviso de quién ya inició sesión.
create or replace function public.admin_access_list()
returns table (id uuid, email text, course_id uuid, created_at timestamptz, joined boolean)
language sql stable security definer set search_path = public
as $$
  select g.id, g.email, g.course_id, g.created_at,
    exists (select 1 from auth.users u where lower(btrim(u.email)) = g.email and u.email_confirmed_at is not null)
  from public.course_access_grants g
  where public.has_role(auth.uid(), 'admin')
  order by g.created_at desc
$$;
revoke all on function public.admin_access_list() from public;
grant execute on function public.admin_access_list() to authenticated;

-- Quien tiene acceso puede abrir el curso aunque sea un borrador.
drop policy if exists "public published" on public.courses;
create policy "public published" on public.courses for select to anon, authenticated
  using (published or public.course_access(id) is not null);

drop function if exists public.course_outline(uuid);
create function public.course_outline(_course_id uuid)
returns table (id uuid, title text, "position" integer, module text)
language sql stable security definer set search_path = public
as $$
  select l.id, l.title, l.position, l.module
  from public.lessons l join public.courses c on c.id = l.course_id
  where l.course_id = _course_id and (c.published or public.course_access(c.id) is not null)
  order by l.position
$$;
grant execute on function public.course_outline(uuid) to anon, authenticated;

commit;
