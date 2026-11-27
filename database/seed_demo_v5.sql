-- Datos FICTICIOS extra (v5): reportes de las categorías nuevas y una zona de alerta
-- (3 reportes de "Arroyos" a menos de 50 m entre sí). Ejecutar DESPUÉS de "flask db upgrade".
-- Es seguro ejecutarlo dos veces: si ya existen, no duplica.
DO $$
DECLARE
  demo_citizen uuid := '00000000-0000-4000-8000-000000000001';
  r record;
  rid int;
BEGIN
  IF EXISTS (SELECT 1 FROM reports WHERE user_id = demo_citizen AND title = 'Arroyo crecido en la calle') THEN
    RAISE NOTICE 'Los datos v5 ya estaban cargados.';
    RETURN;
  END IF;

  FOR r IN
    SELECT * FROM (VALUES
      ('arroyo', 'Arroyo crecido en la calle', 'El arroyo arrastra la basura y no deja pasar a los peatones.', 'Suroccidente', 10.96050, -74.84200, 3),
      ('arroyo', 'Arroyo se llevó una moto', 'Con el aguacero el arroyo bajó con mucha fuerza por la esquina.', 'Suroccidente', 10.96075, -74.84185, 2),
      ('arroyo', 'Arroyo peligroso frente al colegio', 'Los niños no pueden salir del colegio cuando llueve.', 'Suroccidente', 10.96035, -74.84225, 1),
      ('incendio', 'Quema de basura en lote baldío', 'Hay humo constante y las llamas se acercan a las casas.', 'Suroriente', 10.95900, -74.77300, 1),
      ('clima', 'Árbol caído por vendaval', 'El viento fuerte tumbó un árbol sobre la vía.', 'Riomar', 11.0202, -74.8330, 2)
    ) AS t(slug, title, description, locality, lat, lng, hours_ago)
  LOOP
    INSERT INTO reports (user_id, category_id, title, description, latitude, longitude, locality, status, department_id, created_at, updated_at)
    SELECT demo_citizen, c.id, r.title, r.description, r.lat, r.lng, r.locality, 'recibido', c.department_id,
           now() - make_interval(hours => r.hours_ago), now() - make_interval(hours => r.hours_ago)
    FROM categories c WHERE c.slug = r.slug
    RETURNING id INTO rid;

    IF rid IS NOT NULL THEN
      INSERT INTO report_status_history (report_id, from_status, to_status, note, changed_by, created_at)
      VALUES (rid, NULL, 'recibido', NULL, demo_citizen, now() - make_interval(hours => r.hours_ago));
    END IF;
  END LOOP;
END $$;
