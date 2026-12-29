-- Documentos descargables de los cursos. Ejecutar en Supabase -> SQL Editor.
-- Es compatible con la versión de la web que ya está publicada y se puede repetir.
begin;

create table if not exists public.course_files (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  position integer not null default 0,
  section text not null,
  code text not null,
  title text not null,
  path text not null unique,
  size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists course_files_course on public.course_files (course_id, position);

-- Un documento puede aparecer en varias lecciones.
create table if not exists public.lesson_files (
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  file_id uuid not null references public.course_files(id) on delete cascade,
  primary key (lesson_id, file_id)
);
create index if not exists lesson_files_file on public.lesson_files (file_id);

grant select, insert, update, delete on public.course_files, public.lesson_files to authenticated;
grant all on public.course_files, public.lesson_files to service_role;
alter table public.course_files enable row level security;
alter table public.lesson_files enable row level security;

drop policy if exists "enrolled read files" on public.course_files;
create policy "enrolled read files" on public.course_files for select to authenticated
  using (public.is_enrolled(course_id));
drop policy if exists "admin write files" on public.course_files;
create policy "admin write files" on public.course_files for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "enrolled read lesson files" on public.lesson_files;
create policy "enrolled read lesson files" on public.lesson_files for select to authenticated
  using (exists (
    select 1 from public.course_files f where f.id = file_id and public.is_enrolled(f.course_id)
  ));
drop policy if exists "admin write lesson files" on public.lesson_files;
create policy "admin write lesson files" on public.lesson_files for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Carpeta privada: sin acceso al curso no se puede abrir ningún archivo, aunque se tenga la ruta.
insert into storage.buckets (id, name, public) values ('material', 'material', false)
on conflict (id) do update set public = false;

drop policy if exists "enrolled download material" on storage.objects;
create policy "enrolled download material" on storage.objects for select to authenticated
  using (bucket_id = 'material' and exists (
    select 1 from public.course_files f
    where f.path = storage.objects.name and public.is_enrolled(f.course_id)
  ));
drop policy if exists "admin manage material" on storage.objects;
create policy "admin manage material" on storage.objects for all to authenticated
  using (bucket_id = 'material' and public.has_role(auth.uid(), 'admin'))
  with check (bucket_id = 'material' and public.has_role(auth.uid(), 'admin'));

commit;
