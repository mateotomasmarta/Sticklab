# Publicar StickLab

Frontend en **Vercel**, backend en **Render** y base en **Neon**, todo con planes gratuitos.
Se hace una sola vez, en este orden: base → backend → frontend → CORS. Después cada push a `main`
publica solo (Vercel y Render miran el repositorio de GitHub).

## 1. Base de producción en Neon

Producción usa una rama aparte de la de desarrollo, con una base vacía: así los datos de prueba no se mezclan
y Flyway crea las tablas desde cero.

1. En [console.neon.tech](https://console.neon.tech), abrí el proyecto de StickLab → **Branches** →
   **New branch**. Nombre: `production`, a partir de `main`.
2. En la rama `production`, **Databases** → **New database**. Nombre: `sticklab`, dueño: `neondb_owner`.
   (La rama trae una copia de `neondb` con los datos de desarrollo; esa no se usa.)
3. **Connect** → rama `production`, base `sticklab`, **sin** "Connection pooling". Anotá el host
   (termina en `.neon.tech`, sin `-pooler`), el usuario y la contraseña.
4. Armá la URL JDBC (sin usuario ni contraseña):
   `jdbc:postgresql://<host>/sticklab?sslmode=require`

## 2. Backend en Render

1. En [render.com](https://render.com), entrá con tu cuenta de GitHub → **New** → **Blueprint** → elegí el
   repositorio `Sticklab`. Render lee `render.yaml` y propone el servicio `sticklab-api`.
2. Te pide las variables marcadas para completar a mano:
   - `SPRING_DATASOURCE_URL`: la URL JDBC del paso 1.4
   - `SPRING_DATASOURCE_USERNAME` y `SPRING_DATASOURCE_PASSWORD`: los del paso 1.3
   - `CORS_ALLOWED_ORIGINS`: por ahora `https://sticklab.vercel.app` (se corrige en el paso 4 si Vercel da otra)
   - `JWT_SECRET` y `SPRING_PROFILES_ACTIVE` ya vienen resueltos.
3. **Apply**. El primer build tarda unos minutos (arma la imagen con `backend/Dockerfile`). En los logs tiene
   que aparecer `Successfully applied 2 migrations` y `Started StickLabApplication`.
4. Anotá la dirección del servicio (por ejemplo `https://sticklab-api.onrender.com`) y probá
   `https://sticklab-api.onrender.com/actuator/health`: tiene que responder `{"status":"UP"}`.

El plan gratis se duerme después de 15 minutos sin uso: la primera visita después tarda cerca de un minuto
en responder y después anda normal.

## 3. Frontend en Vercel

1. En [vercel.com](https://vercel.com), entrá con GitHub → **Add New** → **Project** → importá `Sticklab`.
2. **Root Directory**: `frontend` (Vercel detecta Vite solo: build `npm run build`, salida `dist`).
3. **Environment Variables**: `VITE_API_URL` = la dirección de Render del paso 2.4, sin `/api` ni barra final.
4. **Deploy**. Anotá la dirección que te da (por ejemplo `https://sticklab.vercel.app`).

`frontend/vercel.json` hace que cualquier ruta (`/biblioteca`, `/ejercicios/...`) abra la app, así se puede
recargar la página o compartir un link.

## 4. CORS final

Si la dirección de Vercel no es la que pusiste en el paso 2.2: en Render → `sticklab-api` → **Environment**,
cambiá `CORS_ALLOWED_ORIGINS` por la dirección exacta (con `https://`, sin barra final; si son varias,
separadas por coma) y guardá: Render vuelve a arrancar el backend.

Probá entrar, crear una cuenta y un ejercicio desde la dirección de Vercel.

## Ingresar con Google (opcional)

Sin esto la app anda igual, sin el botón "Continuar con Google". Se configura una vez y sirve para
desarrollo y producción.

1. En [console.cloud.google.com](https://console.cloud.google.com), creá un proyecto (por ejemplo
   "StickLab").
2. **APIs y servicios** → **Pantalla de consentimiento de OAuth** (o **Google Auth Platform**): tipo
   **Externo**, nombre "StickLab", tu email de soporte y de contacto. No hace falta agregar permisos: alcanzan
   los básicos (email y perfil). En **Público**, **Publicar la app** para que pueda entrar cualquiera (con solo
   esos permisos Google no pide revisión).
3. **Credenciales** → **Crear credenciales** → **ID de cliente de OAuth** → tipo **Aplicación web**.
   En **Orígenes autorizados de JavaScript** agregá:
   - `http://localhost` y `http://localhost:5173` (desarrollo)
   - la dirección de Vercel, por ejemplo `https://sticklab.vercel.app` (producción)

   No hace falta ningún URI de redireccionamiento.
4. Copiá el **ID de cliente** (termina en `.apps.googleusercontent.com`; no es secreto) y cargalo en los dos
   lados:
   - Desarrollo: `VITE_GOOGLE_CLIENT_ID` en `frontend/.env.local` y `GOOGLE_CLIENT_ID` en `backend/.env`
     (guías en los `.env.example`). Volvé a correr `npm run dev`.
   - Producción: `VITE_GOOGLE_CLIENT_ID` en Vercel (y volvé a publicar) y `GOOGLE_CLIENT_ID` en Render.

El backend solo acepta credenciales de Google hechas para ese id de cliente, con el email verificado.

## Asistente de IA (opcional)

El botón **Asistente** del editor arma y cambia ejercicios con Gemini (Google). Sin clave, avisa que no está
disponible. Cada entrenador tiene 20 pedidos por día.

1. En [Google AI Studio](https://aistudio.google.com) entrá con la cuenta del club y tocá **Get API key**.
   Para que Google no use lo que escriben los entrenadores, la clave tiene que ser de un proyecto **con
   facturación** (en el uso gratis, Google puede usar los pedidos para mejorar sus productos).
2. Cargala como `GEMINI_API_KEY`: en `backend/.env` para desarrollo y en Render para producción.
3. Para cambiar de IA (por ejemplo, DeepSeek), alcanza con cualquiera que acepte el formato de chat de
   OpenAI: `AI_BASE_URL` (por ejemplo `https://api.deepseek.com`), `AI_API_KEY` y `AI_MODEL`. Por defecto es
   Gemini con el modelo `gemini-3.5-flash-lite`.

## Cambios en la base de ahora en adelante

Las tablas las maneja Flyway con los archivos de `backend/src/main/resources/db/migration`. Si cambia una
entidad, se agrega un archivo nuevo (`V3__que_cambia.sql`) con el SQL del cambio; nunca se edita uno que ya
corrió. Al arrancar, Hibernate revisa que las tablas coincidan con las entidades (`ddl-auto: validate`) y,
si no, el backend no arranca: los tests de CI lo detectan antes del deploy.
