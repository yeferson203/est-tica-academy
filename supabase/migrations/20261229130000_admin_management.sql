-- Una administradora puede agregar o quitar a otra desde Administrar -> Accesos.
begin;

alter table public.admin_emails drop constraint if exists admin_emails_valid;
alter table public.admin_emails add constraint admin_emails_valid
  check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254);

grant select, insert, delete on public.admin_emails to authenticated;
drop policy if exists "admin manage admins" on public.admin_emails;
create policy "admin manage admins" on public.admin_emails for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Siempre debe quedar al menos una administradora que ya pueda entrar.
create or replace function public.keep_one_admin()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  lock table public.admin_emails in share row exclusive mode;
  if not exists (
    select 1 from public.admin_emails a
    join auth.users u on lower(btrim(u.email)) = a.email
    where a.email <> old.email and u.email_confirmed_at is not null
  ) then
    raise exception 'LAST_ADMIN';
  end if;
  return old;
end;
$$;
revoke all on function public.keep_one_admin() from public, anon, authenticated;
drop trigger if exists keep_one_admin on public.admin_emails;
create trigger keep_one_admin before delete on public.admin_emails
  for each row execute function public.keep_one_admin();

create or replace function public.admin_list()
returns table (email text, joined boolean)
language sql stable security definer set search_path = public
as $$
  select a.email, exists (
    select 1 from auth.users u
    where lower(btrim(u.email)) = a.email and u.email_confirmed_at is not null
  )
  from public.admin_emails a
  where public.has_role(auth.uid(), 'admin')
  order by a.email
$$;
revoke all on function public.admin_list() from public, anon;
grant execute on function public.admin_list() to authenticated;

commit;
