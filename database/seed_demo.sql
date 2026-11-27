-- Datos FICTICIOS para la demostración del prototipo (Sprint 1).
-- Se ejecuta DESPUÉS de "flask db upgrade". Es seguro ejecutarlo dos veces: si ya existen, no duplica.
-- Crea un ciudadano y un funcionario de demostración (sin cuenta de inicio de sesión)
-- y 12 reportes con su historial de estados.

DO $$
DECLARE
  demo_citizen uuid := '00000000-0000-4000-8000-000000000001';
  demo_staff   uuid := '00000000-0000-4000-8000-000000000002';
  r record;
  rid int;
  steps text[];
  i int;
  prev text;
  t0 timestamptz;
  step_hours int;
BEGIN
  INSERT INTO profiles (id, email, full_name, role) VALUES
    (demo_citizen, 'ciudadano.demo@barranquillasmart.test', 'Ciudadano de demostración', 'citizen'),
    (demo_staff,   'funcionario.demo@barranquillasmart.test', 'Funcionario de demostración', 'staff')
  ON CONFLICT (id) DO NOTHING;

  IF EXISTS (SELECT 1 FROM reports WHERE user_id = demo_citizen) THEN
    RAISE NOTICE 'Los datos de demostración ya estaban cargados.';
    RETURN;
  END IF;

  FOR r IN
    SELECT * FROM (VALUES
      ('vias', 'Hueco profundo en vía principal', 'Hueco de casi un metro que obliga a los carros a frenar de golpe. Es peligroso de noche.', 'Riomar', 11.0192, -74.8328, 'en_atencion', 6),
      ('alumbrado', 'Tres postes sin luz en el parque', 'El parque queda totalmente oscuro desde hace una semana.', 'Norte-Centro Histórico', 10.9925, -74.7985, 'resuelto', 9),
      ('residuos', 'Basurero a cielo abierto en una esquina', 'Se acumulan bolsas de basura y escombros; hay malos olores y moscas.', 'Suroriente', 10.9575, -74.7690, 'asignado', 4),
      ('drenaje', 'Calle inundada después de cada aguacero', 'El agua sube hasta la acera y entra a las casas porque el arroyo no tiene salida.', 'Suroccidente', 10.9553, -74.8294, 'en_revision', 2),
      ('movilidad', 'Semáforo intermitente en cruce concurrido', 'El semáforo funciona a ratos y en hora pico se forman trancones.', 'Norte-Centro Histórico', 10.9870, -74.7880, 'recibido', 1),
      ('espacio-publico', 'Andén ocupado por escombros', 'Los peatones, incluidas personas con movilidad reducida, deben caminar por la calle.', 'Metropolitana', 10.9330, -74.8010, 'resuelto', 12),
      ('seguridad', 'Zona oscura y solitaria cerca al paradero', 'Los vecinos dicen que la zona se siente insegura en la noche.', 'Suroccidente', 10.9538, -74.8362, 'recibido', 0),
      ('vias', 'Tapa de alcantarilla hundida', 'La tapa está hundida y los carros la esquivan invadiendo el otro carril.', 'Metropolitana', 10.9309, -74.8055, 'rechazado', 5),
      ('alumbrado', 'Lámpara que parpadea toda la noche', 'La luz se prende y se apaga constantemente.', 'Riomar', 11.0209, -74.8314, 'en_atencion', 3),
      ('residuos', 'Contenedor lleno desde hace días', 'El contenedor no se ha vaciado y la basura ya está en el piso.', 'Norte-Centro Histórico', 10.9800, -74.7820, 'resuelto', 7),
      ('drenaje', 'Canal tapado con basura', 'El canal está lleno de plásticos y ramas antes de la temporada de lluvias.', 'Suroriente', 10.9640, -74.7760, 'asignado', 8),
      ('movilidad', 'Falta señalización en zona escolar', 'No hay señales ni pasos peatonales cerca del colegio.', 'Suroccidente', 10.9589, -74.8215, 'en_revision', 2)
    ) AS v(slug, title, descr, loc, lat, lng, final_status, days)
  LOOP
    t0 := now() - make_interval(days => r.days, hours => 3);
    step_hours := 6 + r.days * 2;
    steps := CASE r.final_status
      WHEN 'recibido'    THEN ARRAY['recibido']
      WHEN 'en_revision' THEN ARRAY['recibido', 'en_revision']
      WHEN 'asignado'    THEN ARRAY['recibido', 'en_revision', 'asignado']
      WHEN 'en_atencion' THEN ARRAY['recibido', 'en_revision', 'asignado', 'en_atencion']
      WHEN 'resuelto'    THEN ARRAY['recibido', 'en_revision', 'asignado', 'en_atencion', 'resuelto']
      WHEN 'rechazado'   THEN ARRAY['recibido', 'en_revision', 'rechazado']
    END;

    INSERT INTO reports (user_id, category_id, title, description, latitude, longitude, locality, status,
                         department_id, created_at, updated_at, resolved_at)
    SELECT demo_citizen, c.id, r.title, r.descr, r.lat, r.lng, r.loc, r.final_status,
           CASE WHEN r.final_status IN ('asignado', 'en_atencion', 'resuelto') THEN c.department_id END,
           t0,
           t0 + make_interval(hours => (array_length(steps, 1) - 1) * step_hours),
           CASE WHEN r.final_status = 'resuelto' THEN t0 + make_interval(hours => (array_length(steps, 1) - 1) * step_hours) END
    FROM categories c
    WHERE c.slug = r.slug
    RETURNING id INTO rid;

    prev := NULL;
    FOR i IN 1..array_length(steps, 1) LOOP
      INSERT INTO report_status_history (report_id, from_status, to_status, note, changed_by, created_at)
      VALUES (
        rid, prev, steps[i],
        CASE steps[i]
          WHEN 'asignado'  THEN 'Enviado a la dependencia responsable.'
          WHEN 'resuelto'  THEN 'Trabajo terminado y verificado en sitio (dato ficticio).'
          WHEN 'rechazado' THEN 'Reporte duplicado de otro ya registrado en el mismo punto (dato ficticio).'
        END,
        CASE WHEN i = 1 THEN demo_citizen ELSE demo_staff END,
        t0 + make_interval(hours => (i - 1) * step_hours)
      );
      prev := steps[i];
    END LOOP;
  END LOOP;
END $$;
