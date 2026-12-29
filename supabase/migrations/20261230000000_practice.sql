-- Entrega del video práctico y calificación. Ejecutar en Supabase -> SQL Editor ANTES de
-- publicar la web que la usa. Es compatible con la versión ya publicada y se puede repetir.
begin;

alter table public.courses add column if not exists requires_practice boolean not null default false;

create table if not exists public.practice_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'sent', 'approved', 'repeat')),
  video_id text not null,
  levels jsonb,
  reasons text[] not null default '{}',
  score numeric(4, 1),
  did_well text,
  to_improve text,
  reviewed_by uuid,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  reviewed_at timestamptz
);
-- Una sola entrega abierta o aprobada por alumna y curso; las que se repiten quedan de historial.
create unique index if not exists practice_one_open on public.practice_submissions (user_id, course_id)
  where status <> 'repeat';

-- La alumna solo lee lo suyo. Nadie escribe desde el navegador: lo hace el servidor.
grant select on public.practice_submissions to authenticated;
grant all on public.practice_submissions to service_role;
alter table public.practice_submissions enable row level security;
drop policy if exists "own practice" on public.practice_submissions;
create policy "own practice" on public.practice_submissions for select to authenticated
  using (user_id = auth.uid());

-- Documentos de la práctica (ruta: alumna/entrega/documento). Carpeta privada.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('entregas', 'entregas', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "own practice files read" on storage.objects;
create policy "own practice files read" on storage.objects for select to authenticated
  using (bucket_id = 'entregas' and split_part(name, '/', 1) = auth.uid()::text);

-- Solo mientras la entrega es un borrador: después de enviarla ya no se cambia.
create or replace function public.practice_file_open(_path text)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.practice_submissions s
    where s.user_id = auth.uid() and s.status = 'draft'
      and _path in (
        s.user_id || '/' || s.id || '/ficha',
        s.user_id || '/' || s.id || '/plan',
        s.user_id || '/' || s.id || '/autorizacion'
      )
  )
$$;
revoke all on function public.practice_file_open(text) from public;
grant execute on function public.practice_file_open(text) to authenticated;

drop policy if exists "own practice files add" on storage.objects;
create policy "own practice files add" on storage.objects for insert to authenticated
  with check (bucket_id = 'entregas' and public.practice_file_open(name));
drop policy if exists "own practice files replace" on storage.objects;
create policy "own practice files replace" on storage.objects for update to authenticated
  using (bucket_id = 'entregas' and public.practice_file_open(name))
  with check (bucket_id = 'entregas' and public.practice_file_open(name));

update public.courses set requires_practice = true where slug = 'limpieza-facial-metodo-piel';

commit;

select slug, requires_practice, published from public.courses order by created_at;
