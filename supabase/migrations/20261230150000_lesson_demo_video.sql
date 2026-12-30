-- Segundo video opcional de una lección: la demostración del procedimiento.
-- Ejecutar en Supabase -> SQL Editor ANTES de publicar la web que la usa. Se puede repetir.
-- Las reglas de acceso de lessons ya cubren esta columna.
alter table public.lessons add column if not exists demo_video_url text;
