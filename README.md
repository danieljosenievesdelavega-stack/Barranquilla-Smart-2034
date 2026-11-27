# Barranquilla Smart 2034

Plataforma de gestión urbana inteligente y sostenible. Prototipo del **Sprint 1 (QuiJam)**, con **datos ficticios**.
El escenario de Barranquilla como sede del Mundial 2034 es **hipotético**.

## Qué hace
- **Sin cuenta:** ver el mapa de reportes, el detalle y el seguimiento de cada uno, y los indicadores.
- **Con cuenta (ciudadano):** crear reportes con ubicación y foto opcional; ver "Mis reportes".
- **Funcionario (staff/admin):** revisar reportes y avanzar su estado:
  recibido → en revisión → asignado → en atención → resuelto (o rechazado). Cada cambio queda en el historial.
- El público **nunca** ve quién hizo un reporte.

## Tecnologías
React + Vite · React Router · Leaflet + OpenStreetMap · Recharts · Python + Flask · SQLAlchemy · Alembic (Flask-Migrate) ·
marshmallow · PostgreSQL + PostGIS en Supabase · Supabase Auth y Storage · Pytest · GitHub Actions.

```
frontend/   React (Vite)        → http://localhost:5173
backend/    API Flask           → http://localhost:5000 (Vite reenvía /api aquí)
database/   seed_demo.sql, seed_demo_v5.sql y seed_demo_v6.sql (datos ficticios)
docs/       decisiones.md (por qué se eligió cada cosa y riesgos aceptados)
```

## Forma fácil en Windows (recomendada)
Abre la carpeta del proyecto en VS Code y, en la terminal (PowerShell):
```powershell
# 1) Solo la primera vez: instala todo y te pide la contraseña de la base de datos y la secret key
powershell -ExecutionPolicy Bypass -File .\configurar.ps1
# 2) Cada vez que quieras usar la plataforma: abre backend + página + navegador
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
```
Los archivos `.env` NO vienen en el zip (así nunca se borran tus datos secretos al descomprimir una versión nueva).

## Desplegar en Vercel

1. Suba el repositorio a GitHub y cree un proyecto nuevo en Vercel importando ese repositorio.
2. Mantenga como directorio raíz del proyecto la carpeta raíz del repositorio. El archivo `vercel.json` se encarga del frontend React y de la API Flask.
3. Configure las variables de entorno del backend en **Vercel > Project Settings > Environment Variables**:
   - `DATABASE_URL`: URL PostgreSQL de Supabase (puede incluir `{DB_PASSWORD}`).
   - `DB_PASSWORD`: contraseña de PostgreSQL, si `DATABASE_URL` usa `{DB_PASSWORD}`.
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_KEY`
   - `CORS_ORIGINS`: URL final de Vercel, por ejemplo `https://tu-proyecto.vercel.app`.
   - `GOOGLE_CLIENT_ID` y `MYMEMORY_EMAIL` son opcionales.
4. Ejecute las migraciones antes del primer despliegue desde su PC:
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m flask --app wsgi db upgrade
   ```
   Este comando usa `backend/.env`; las variables deben ser las mismas de producción.
5. En Vercel, seleccione **Deploy**. El sitio quedará disponible en `https://tu-proyecto.vercel.app` y `/api/*` se enviará a Flask.

Las variables públicas de Supabase y Google también deben configurarse en Vercel si necesita autenticación:
`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `VITE_GOOGLE_CLIENT_ID`.

## Cómo correrlo a mano (PowerShell, terminal de VS Code)

### Backend (terminal 1)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
# Completa backend\.env: DB_PASSWORD (contraseña de la base de datos) y SUPABASE_SERVICE_KEY (secret key)
flask --app wsgi db upgrade
python -m pytest -q
flask --app wsgi run --port 5000
```
Si PowerShell no deja activar el entorno: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` y repite la activación.

### Frontend (terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Abre http://localhost:5173 y revísalo también con la extensión **Mobile Preview** de VS Code.

## Dar rol de funcionario
Crea tu cuenta en la página y luego, en Supabase > SQL Editor:
```sql
update profiles set role = 'staff' where email = 'tu-correo@ejemplo.com';
```

## Seguridad (resumen)
- Las claves secretas solo van en `backend/.env` (ignorado por Git).
- RLS activo y sin políticas en todas las tablas: solo el backend accede a los datos.
- El servidor valida datos, permisos, rol y transiciones de estado; el navegador solo ayuda.
- Las fotos se validan por su contenido real y se re-codifican (se borran los metadatos GPS).
- Límite anti-spam: 5 reportes por hora por usuario.

Riesgos aceptados para la demo y pendientes antes de usarla con ciudadanos reales: ver `docs/decisiones.md`.
