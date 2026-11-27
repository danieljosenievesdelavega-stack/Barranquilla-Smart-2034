-- Datos FICTICIOS (v6): zonas rojas de seguridad.
-- 3 reportes de "Seguridad" a menos de 50 m en cada uno de 5 barrios señalados por la prensa local
-- como de los más afectados por la violencia (El Heraldo, El Tiempo): Rebolo, La Chinita, La Luz,
-- Las Nieves y Siete de Abril. Las ubicaciones son aproximadas y los reportes son inventados.
-- Ejecutar DESPUÉS de "flask db upgrade". Es seguro ejecutarlo dos veces: si ya existen, no duplica.
DO $$
DECLARE
  demo_citizen uuid := '00000000-0000-4000-8000-000000000001';
  demo_staff   uuid := '00000000-0000-4000-8000-000000000002';
  r record;
  rid int;
BEGIN
  IF EXISTS (SELECT 1 FROM reports WHERE user_id = demo_citizen AND title = 'Atracos frecuentes en la esquina de Rebolo') THEN
    RAISE NOTICE 'Los datos v6 ya estaban cargados.';
    RETURN;
  END IF;

  FOR r IN
    SELECT * FROM (VALUES
      ('Atracos frecuentes en la esquina de Rebolo', 'Vecinos reportan atracos a mano armada en la noche, sobre todo a personas que salen del trabajo.', 'Suroriente', 10.96600, -74.77200, 'en_revision', 6),
      ('Motos sin placa merodeando en Rebolo', 'Grupos en motos sin placa pasan varias veces por la cuadra; la comunidad se siente intimidada.', 'Suroriente', 10.96618, -74.77188, 'recibido', 3),
      ('Calle oscura e insegura en Rebolo', 'La cuadra no tiene vigilancia ni buena iluminación y se han presentado robos.', 'Suroriente', 10.96585, -74.77184, 'recibido', 1),
      ('Atracos frecuentes en la esquina de La Chinita', 'Vecinos reportan atracos a mano armada en la noche, sobre todo a personas que salen del trabajo.', 'Suroriente', 10.95450, -74.76700, 'en_revision', 6),
      ('Motos sin placa merodeando en La Chinita', 'Grupos en motos sin placa pasan varias veces por la cuadra; la comunidad se siente intimidada.', 'Suroriente', 10.95468, -74.76688, 'recibido', 3),
      ('Calle oscura e insegura en La Chinita', 'La cuadra no tiene vigilancia ni buena iluminación y se han presentado robos.', 'Suroriente', 10.95435, -74.76684, 'recibido', 1),
      ('Atracos frecuentes en la esquina de La Luz', 'Vecinos reportan atracos a mano armada en la noche, sobre todo a personas que salen del trabajo.', 'Suroriente', 10.96000, -74.77900, 'en_revision', 6),
      ('Motos sin placa merodeando en La Luz', 'Grupos en motos sin placa pasan varias veces por la cuadra; la comunidad se siente intimidada.', 'Suroriente', 10.96018, -74.77888, 'recibido', 3),
      ('Calle oscura e insegura en La Luz', 'La cuadra no tiene vigilancia ni buena iluminación y se han presentado robos.', 'Suroriente', 10.95985, -74.77884, 'recibido', 1),
      ('Atracos frecuentes en la esquina de Las Nieves', 'Vecinos reportan atracos a mano armada en la noche, sobre todo a personas que salen del trabajo.', 'Suroriente', 10.95200, -74.78500, 'en_revision', 6),
      ('Motos sin placa merodeando en Las Nieves', 'Grupos en motos sin placa pasan varias veces por la cuadra; la comunidad se siente intimidada.', 'Suroriente', 10.95218, -74.78488, 'recibido', 3),
      ('Calle oscura e insegura en Las Nieves', 'La cuadra no tiene vigilancia ni buena iluminación y se han presentado robos.', 'Suroriente', 10.95185, -74.78484, 'recibido', 1),
      ('Atracos frecuentes en la esquina de Siete de Abril', 'Vecinos reportan atracos a mano armada en la noche, sobre todo a personas que salen del trabajo.', 'Suroccidente', 10.96400, -74.81800, 'en_revision', 6),
      ('Motos sin placa merodeando en Siete de Abril', 'Grupos en motos sin placa pasan varias veces por la cuadra; la comunidad se siente intimidada.', 'Suroccidente', 10.96418, -74.81788, 'recibido', 3),
      ('Calle oscura e insegura en Siete de Abril', 'La cuadra no tiene vigilancia ni buena iluminación y se han presentado robos.', 'Suroccidente', 10.96385, -74.81784, 'recibido', 1)
    ) AS t(title, description, locality, lat, lng, status, hours_ago)
  LOOP
    INSERT INTO reports (user_id, category_id, title, description, latitude, longitude, locality, status, department_id, created_at, updated_at)
    SELECT demo_citizen, c.id, r.title, r.description, r.lat, r.lng, r.locality, r.status, c.department_id,
           now() - make_interval(hours => r.hours_ago), now() - make_interval(hours => r.hours_ago)
    FROM categories c WHERE c.slug = 'seguridad'
    RETURNING id INTO rid;

    INSERT INTO report_status_history (report_id, from_status, to_status, note, changed_by, created_at)
    VALUES (rid, NULL, 'recibido', NULL, demo_citizen, now() - make_interval(hours => r.hours_ago));
    IF r.status = 'en_revision' THEN
      INSERT INTO report_status_history (report_id, from_status, to_status, note, changed_by, created_at)
      VALUES (rid, 'recibido', 'en_revision', NULL, demo_staff, now() - make_interval(hours => r.hours_ago - 1));
    END IF;
  END LOOP;
END $$;
