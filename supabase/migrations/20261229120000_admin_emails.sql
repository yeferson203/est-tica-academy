-- Permite varias cuentas administradoras. Los correos no se escriben en este archivo porque el
-- repositorio es público: se agregan desde Administrar -> Accesos o en Supabase:
--   insert into public.admin_emails (email) values ('correo en minúsculas');
begin;

create table if not exists public.admin_emails (
  email text primary key check (email = lower(btrim(email)))
);
-- Sin permisos por ahora: 20261229130000_admin_management.sql da acceso solo a administradoras.
alter table public.admin_emails enable row level security;
revoke all on public.admin_emails from anon, authenticated;

insert into public.admin_emails (email) values ('yeffersonrosero15@gmail.com') on conflict do nothing;

-- Solo cuentan los correos confirmados.
create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$
  select case when _role = 'admin' then exists (
    select 1
    from auth.users u
    join public.admin_emails a on a.email = lower(btrim(u.email))
    where u.id = _user_id and u.email_confirmed_at is not null
  ) else exists (
    select 1 from public.user_roles ur where ur.user_id = _user_id and ur.role = _role
  ) end
$$;

commit;
