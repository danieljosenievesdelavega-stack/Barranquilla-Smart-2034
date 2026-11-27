# Decisiones de arquitectura (ADR)

## 001. Frontend React + Vite y backend Flask separados
Fecha: 2026-11-26 · Estado: aceptada
- **Contexto:** prototipo del Sprint 1 de QuiJam, para presentar el mismo día.
- **Decisión:** SPA en React (Vite, React Router, React-Leaflet, Recharts) y API REST en Flask (SQLAlchemy, Alembic vía Flask-Migrate, marshmallow).
- **Alternativa considerada:** FastAPI; se eligió Flask porque el equipo ya lo conoce.

## 002. Supabase para PostgreSQL + PostGIS, Auth y Storage
Fecha: 2026-11-26 · Estado: aceptada
- El navegador solo usa Supabase para **iniciar sesión**. Todos los datos pasan por Flask.
- Las tablas tienen **RLS activo y sin políticas**, así la API pública de Supabase no puede leerlas ni escribirlas (requisitos 272 y 273). Flask se conecta como dueño de las tablas.
- Flask valida el token de cada petición preguntándole a Supabase Auth (`/auth/v1/user`).
- Las fotos se suben desde Flask con la clave secreta; antes se re-codifican a JPEG para borrar metadatos (GPS).

## 003. Acceso público sin cuenta
Fecha: 2026-11-26 · Estado: aceptada
- Ver el mapa, los reportes y los indicadores no pide ningún dato.
- Solo se pide cuenta para crear reportes o subir fotos.
- El público nunca ve quién reportó; solo el personal (staff/admin) ve el correo del autor.

## 004. Zona = localidad elegida por el ciudadano
Fecha: 2026-11-26 · Estado: aceptada (temporal)
- Los indicadores "por zona" usan las 5 localidades. Se elige en el formulario para no depender todavía de polígonos oficiales.
- Mejora futura: calcular la localidad con PostGIS a partir de polígonos oficiales.

## 005. Flujo de estados validado en el servidor
recibido → en revisión → asignado → en atención → resuelto (o rechazado desde recibido / en revisión).
Nota obligatoria para "rechazado" y "resuelto". Cada cambio queda en `report_status_history`.

## Riesgos aceptados para la demo (datos ficticios)
- Bucket de fotos público (cualquiera con el enlace ve la foto).
- Sin MFA para funcionarios, sin monitoreo de errores ni backups probados.
- Aviso de privacidad en borrador (falta revisión de un abogado).
- Plan gratuito: Render se apaga tras 15 min sin uso; Supabase se pausa tras 1 semana sin actividad.
Antes de usar la plataforma con ciudadanos reales, estos puntos deben resolverse.
