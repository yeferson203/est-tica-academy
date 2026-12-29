# Estética Academy

Academia de cursos online de estética con inicio de sesión, pagos y certificados.

## Desarrollo local

Requiere Node.js y npm.

```sh
npm install
npm run dev
```

Configura tu proyecto Supabase en `.env.local` con `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Para las operaciones administrativas del servidor también necesitarás `SUPABASE_SERVICE_ROLE_KEY`; mantenla solo en el servidor y nunca la publiques ni la compartas. Habilita Google como proveedor OAuth en Supabase y configura la URL de redirección de la aplicación.

Para crear las tablas y los datos iniciales, ejecuta en Supabase → SQL Editor, en este orden, las migraciones `supabase/migrations/20261026001500_init_academy.sql` y `supabase/migrations/20261026003000_lock_admin_to_email.sql`. La segunda migración asegura que `yeffersonrosero15@gmail.com` sea la única cuenta con permisos de administración, incluso si otra cuenta tenía previamente el rol `admin`. En una base de datos que ya ejecutó la migración inicial, ejecuta solo la segunda. La ejecución requiere una cuenta con acceso al proyecto.

La autorización de tratamiento de datos se registra en `privacy_consents`. Ejecuta también `supabase/migrations/20261026020000_privacy_consents.sql` en Supabase antes de desplegar la versión que solicita autorización durante el inicio de sesión. Las políticas públicas están en `/privacidad` y `/cookies`; revísalas con asesoría legal antes de usarlas como documento jurídico definitivo.

Antes de desplegar la versión con el diseño de mglorenabahos.com, ejecuta `supabase/migrations/20261223000000_security_hardening.sql`: hace privada la lista de certificados, valida el progreso y protege compras y certificados al borrar cursos. Sin ella, la página de certificados no funciona.

Para migraciones de base de datos configura `DATABASE_URL`; para las tareas protegidas por cron configura `CRON_SECRET` y, opcionalmente, `CRON_SECRET_PREVIOUS`.

Para validar el proyecto:

```sh
npm test
npm run build
```

## Acceso por correo y revisión de cursos

En **Administrar → Accesos** se escribe el correo de una persona y se elige si revisa todos los cursos (también borradores) o entra como alumna a uno. Al iniciar sesión con ese correo ya tiene acceso, sin comprar. Requiere ejecutar antes `supabase/migrations/20261228000000_email_access.sql`. La edición sigue reservada a las cuentas administradoras: sus correos están en la tabla `admin_emails` y se agregan o se quitan ahí mismo, en Accesos. Siempre debe quedar al menos una.

## Videos con Bunny Stream

1. Ejecuta `supabase/cursos/limpieza-facial-metodo-piel.sql` en Supabase: crea el curso como borrador.
2. En Bunny crea una biblioteca de Stream y activa _Embed view token authentication_ en Security.
3. Guarda en `.env.local` (nunca en GitHub): `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_API_KEY` (clave de la biblioteca) y `BUNNY_STREAM_TOKEN_KEY` (clave de Security, es otra). En Netlify hacen falta las tres: las dos primeras permiten que las alumnas suban su video práctico.
4. `node --env-file=.env.local scripts/subir-videos-bunny.mjs supabase/cursos/limpieza-facial-metodo-piel.json "carpeta con los videos exportados"`
5. Ejecuta en Supabase el archivo `-videos.sql` que deja el programa.

## Práctica final

La alumna envía su video (directo a Bunny) y tres documentos (carpeta privada `entregas` de Supabase). Se califica en **Administrar → Prácticas** con la rúbrica R35: se da por lograda con 80 puntos y sin correcciones de seguridad. Sirve de seguimiento: en los cursos con `requires_practice` el certificado pide haberla enviado, sin esperar la revisión, además de lecciones completas y examen aprobado. El examen tiene 3 intentos y cuenta la nota más alta (`20261229200000_quiz_attempts_limit.sql`). Antes de publicar esta versión hay que ejecutar `supabase/migrations/20261230000000_practice.sql` y poner en Netlify las variables de Bunny.
