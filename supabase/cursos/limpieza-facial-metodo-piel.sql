-- Curso Limpieza Facial Profunda · Método PIEL, como BORRADOR (no se ve ni se vende).
-- Ejecutar en Supabase -> SQL Editor después de 20261228000000_email_access.sql.
-- Se puede repetir: si el curso ya tiene lecciones, no toca nada.
begin;

insert into public.courses (slug, title, subtitle, description, price_cop, duration, level, published)
values ('limpieza-facial-metodo-piel', 'Limpieza Facial Profunda · Método PIEL', 'El protocolo profesional, paso a paso',
  'Aprende la limpieza facial profesional de principio a fin: conocer la piel, analizarla, preparar una cabina segura, limpiar, exfoliar, extraer con cuidado, finalizar el tratamiento y atender a tu clienta.',
  250000, '61 videos · 75 minutos', 'Intermedio', false)
on conflict (slug) do nothing;

insert into public.lessons (course_id, position, module, title)
select c.id, v.position, v.module, v.title
from public.courses c cross join (values
  (1, '1. Fundamentos de la limpieza facial', 'Bienvenida al curso'),
  (2, '1. Fundamentos de la limpieza facial', '¿Qué es una limpieza facial?'),
  (3, '1. Fundamentos de la limpieza facial', '¿Por qué aprender limpieza facial?'),
  (4, '1. Fundamentos de la limpieza facial', 'Ética, entrevista y consentimiento'),
  (5, '1. Fundamentos de la limpieza facial', 'Límites de actuación y derivación'),
  (6, '1. Fundamentos de la limpieza facial', 'El Método PIEL'),
  (7, '2. Anatomía y fisiología de la piel', 'Estructura cutánea y capas de la piel'),
  (8, '2. Anatomía y fisiología de la piel', 'Barrera cutánea y manto hidrolipídico'),
  (9, '2. Anatomía y fisiología de la piel', 'Unidad pilosebácea'),
  (10, '2. Anatomía y fisiología de la piel', 'Exposoma y envejecimiento'),
  (11, '2. Anatomía y fisiología de la piel', 'Alteraciones vs. inestetismos'),
  (12, '3. Tipos de piel y análisis estético', 'Tipos de piel'),
  (13, '3. Tipos de piel y análisis estético', 'Condiciones cutáneas'),
  (14, '3. Tipos de piel y análisis estético', 'Ojos y manos que analizan'),
  (15, '3. Tipos de piel y análisis estético', 'La entrevista inicial'),
  (16, '3. Tipos de piel y análisis estético', 'Saber decir “hoy no”'),
  (17, '4. Bioseguridad, higiene y preparación del espacio', 'Principios de bioseguridad'),
  (18, '4. Bioseguridad, higiene y preparación del espacio', 'Limpiar, desinfectar y esterilizar'),
  (19, '4. Bioseguridad, higiene y preparación del espacio', 'Preparar la cabina'),
  (20, '4. Bioseguridad, higiene y preparación del espacio', 'Higiene de manos'),
  (21, '4. Bioseguridad, higiene y preparación del espacio', 'Gestión de residuos'),
  (22, '5. Productos cosméticos e ingredientes activos', 'Tipos de limpiadores'),
  (23, '5. Productos cosméticos e ingredientes activos', 'pH cosmético y tolerancia'),
  (24, '5. Productos cosméticos e ingredientes activos', 'Exfoliar no es lijar la piel'),
  (25, '5. Productos cosméticos e ingredientes activos', 'Principios activos clave'),
  (26, '5. Productos cosméticos e ingredientes activos', 'Leer la etiqueta'),
  (27, '6. Preparación de la piel y técnicas de limpieza', 'Acomodar a la clienta'),
  (28, '6. Preparación de la piel y técnicas de limpieza', 'Higiene inicial y desmaquillado'),
  (29, '6. Preparación de la piel y técnicas de limpieza', 'Retirada y secado'),
  (30, '6. Preparación de la piel y técnicas de limpieza', 'Tonificar de verdad'),
  (31, '6. Preparación de la piel y técnicas de limpieza', 'Confirmar el diagnóstico'),
  (32, '7. Exfoliación, emoliencia y aparatología básica', 'Elegir el exfoliante'),
  (33, '7. Exfoliación, emoliencia y aparatología básica', 'Vapor de ozono y alternativas'),
  (34, '7. Exfoliación, emoliencia y aparatología básica', 'Aparatología básica'),
  (35, '7. Exfoliación, emoliencia y aparatología básica', 'Tolerancia y contraindicaciones'),
  (36, '7. Exfoliación, emoliencia y aparatología básica', 'Higiene de los equipos'),
  (37, '8. Extracción de comedones y manejo de la piel', 'Tipología de lesiones'),
  (38, '8. Extracción de comedones y manejo de la piel', 'Extracción manual segura'),
  (39, '8. Extracción de comedones y manejo de la piel', 'Riesgos y cuándo detenerse'),
  (40, '8. Extracción de comedones y manejo de la piel', 'Antisepsia y descongestión'),
  (41, '8. Extracción de comedones y manejo de la piel', 'Registro y documentación'),
  (42, '9. Mascarillas, masaje cosmético y finalización', 'Clasificación de mascarillas'),
  (43, '9. Mascarillas, masaje cosmético y finalización', 'Aplicación y retirada'),
  (44, '9. Mascarillas, masaje cosmético y finalización', 'Masaje cosmético'),
  (45, '9. Mascarillas, masaje cosmético y finalización', 'Sellado e hidratación'),
  (46, '9. Mascarillas, masaje cosmético y finalización', 'Fotoprotección solar'),
  (47, '10. Protocolo integral de limpieza facial', 'El protocolo completo'),
  (48, '10. Protocolo integral de limpieza facial', 'Preparar e identificar'),
  (49, '10. Protocolo integral de limpieza facial', 'Fase Ejecutar'),
  (50, '10. Protocolo integral de limpieza facial', 'Lograr continuidad'),
  (51, '10. Protocolo integral de limpieza facial', 'Evaluar resultados'),
  (52, '11. Atención al cliente y experiencia profesional', 'Recepción empática'),
  (53, '11. Atención al cliente y experiencia profesional', 'Explicar el tratamiento'),
  (54, '11. Atención al cliente y experiencia profesional', 'Dudas e inconformidades'),
  (55, '11. Atención al cliente y experiencia profesional', 'Rutina domiciliaria'),
  (56, '11. Atención al cliente y experiencia profesional', 'Privacidad y fotografía'),
  (57, '12. Emprendimiento, evaluación y certificación', 'Costos del servicio'),
  (58, '12. Emprendimiento, evaluación y certificación', 'Precio y ganancia'),
  (59, '12. Emprendimiento, evaluación y certificación', 'Marketing educativo'),
  (60, '12. Emprendimiento, evaluación y certificación', 'Evaluación final'),
  (61, '12. Emprendimiento, evaluación y certificación', 'Cierre y certificación')
) as v(position, module, title)
where c.slug = 'limpieza-facial-metodo-piel'
  and not exists (select 1 from public.lessons l where l.course_id = c.id);

commit;
