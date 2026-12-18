# Tareas de StickLab

Construcción por partes. **Orden actual (decidido el 3/12): primero todo el backend del MVP (1.1, 1.2, 2.1–2.3, 5.1) y después el frontend** (0.5, 0.6, 1.3–1.5, 2.4, 2.5, fases 3 y 4, 5.2).
🔸 = tiene decisiones a consultar antes de arrancar.

## Fase 0 · Base del proyecto
- [x] **0.1** Estructura del repo, `.gitignore`, README, `CLAUDE.md`, `TAREAS.md`
- [x] **0.2** Esqueleto del backend: Spring Boot 4.2, Maven, Java 21, paquetes de `com.sticklab`, perfiles dev/prod (YAML), `.gitattributes`
- [x] **0.3** Base de datos local: Postgres 17 en Docker Compose, tablas con Hibernate `ddl-auto=update` (revisar en Fase 7), Actuator health
- [x] **0.3b** Docker Compose de desarrollo con `docker compose watch` (db + backend; frontend se suma en 0.4)
- [x] **0.4** Esqueleto del frontend: Vite 8 + React 19 + TS, Tailwind v4, React Router, npm + Node 24, Oxlint + Prettier, servicio en Docker Compose
- [x] **0.5** Tokens del design system en Tailwind v4 (`@theme` con los mismos nombres que Stitch), plugin `forms`, fuentes con Fontsource e íconos Material Symbols desde Google Fonts; diseños de Stitch en `docs/diseno/`
- [x] **0.6** Layout general: barra lateral de 240px desde 1024px y barra inferior debajo; Perfil abre menú con nombre, email y Cerrar sesión; rutas en español; carpetas por funcionalidad (usuario de ejemplo hasta la 1.3)
- [x] **0.7** Sin Docker para desarrollar (4/12): `npm run dev` en la raíz levanta backend y frontend; base en el PostgreSQL 17 de la PC. Queda `backend/Dockerfile` para el deploy

## Fase 1 · Cuentas (login de punta a punta)
- [x] **1.1** Backend: entidad `User`, registro (abierto, queda logueado), login, BCrypt, JWT HS256 de 7 días en header Authorization (OAuth2 Resource Server), `GET /api/users/me`
- [x] **1.2** Backend: `@RestControllerAdvice` con ProblemDetail (RFC 9457) y mensajes en español, 401/403 con el mismo formato, CORS por perfil
- [x] **1.3** Frontend: cliente de API (`apiFetch` con fetch), TanStack Query, sesión en Zustand guardada en localStorage, rutas protegidas (`RequireAuth`/`GuestOnly`), proxy de Vite en desarrollo
- [x] **1.4** Frontend: vista login/registro (desktop + celular) desde Stitch. Registro con nombre (en lugar de club), modo alternado en la misma pantalla, validación propia en español y aviso de sesión vencida
- [x] **1.5** Componentes base genéricos de todas las vistas (botones por estilo, selección, etiquetas, campos, Card, Menu, Callout) y catálogo `/componentes` solo en desarrollo. Las piezas propias del editor, reproductor y sesiones van en sus fases

## Fase 2 · Biblioteca y ficha del ejercicio
- [x] **2.1** Backend: entidad `Exercise` (solo título y deporte obligatorios), enums `Sport`, `Objective` (9 valores), `Category` (7 edades), `Intensity`; animación en JSONB libre hasta la 3.1
- [x] **2.2** Backend: CRUD con control de dueño (ajeno = 404), listado resumido sin paginar, búsqueda por título sin mayúsculas ni tildes, filtros, últimos modificados primero, un solo PUT, borrado definitivo
- [x] **2.3** Backend: duplicar ejercicio ("Título (copia)", "(copia 2)"…)
- [x] **2.4** Frontend: vista biblioteca (desktop + celular), búsqueda, filtros en la URL, duplicar, eliminar con confirmación, avisos flotantes. Backend: campo `thumbnail` (PNG como data URL) para la miniatura que va a generar el editor
- [x] **2.5** Frontend: ficha técnica dentro de un editor provisorio (`/ejercicios/nuevo` y `/ejercicios/:id`): barra de arriba de Stitch con Césped/Patines y Guardar ("Guardado" un momento), panel lateral en PC y panel que sube desde abajo en celular. Se crea en la base al primer Guardar. Aviso al salir con cambios sin guardar. La pizarra es la cancha vacía hasta la Fase 3

## Fase 3 · Editor
- [x] **3.1** Formato de la animación (ver CLAUDE.md) y `features/editor/animation.js`: crear y modificar, leer lo guardado, escalar al cambiar de deporte, duraciones. Backend: límite de 500.000 caracteres. Errores de la API que no son de la ficha se muestran en un aviso
- [x] **3.2** Store de Zustand del editor con deshacer/rehacer propio (100 cambios; pizarra y deporte), conectado al editor: guarda la animación, botones Deshacer/Rehacer y atajos de teclado
- [x] **3.3** Canchas de patines y césped con Konva, en metros y medidas reglamentarias, escaladas al espacio disponible; parada cuando el espacio es más alto que ancho; margen alrededor para elementos fuera de la cancha
- [x] **3.4** Elementos (jugadores, arquero, bocha, conos, vallas, mini arcos y textos): agregar tocando o arrastrando la herramienta, mover, girar, barra flotante para editar, colores de equipo, cajón de herramientas en celular. Además: marcas del córner corto y líneas de 23 m lisas en césped
- [x] **3.5** Flechas (pase, conducción, desplazamiento, tiro), por paso y solo dibujo: se dibujan arrastrando, imán a los elementos, color del equipo de quien la hace (o libre; el tiro siempre naranja), curvas con la manija del medio, barra flotante para editarlas
- [x] **3.5b** Ficha técnica: solo título, deporte, categoría, duración, objetivo y descripción. Backend: campo nuevo `description` (hasta 2000) y se borran jugadores, intensidad (enum `Intensity`) y materiales de la API, la entidad y el frontend; columnas viejas borradas a mano de la base local. El deporte pasa a la ficha y la barra de arriba del editor queda solo con el título (pedido el 3/12)
- [x] **3.6** Zonas sombreadas: rectángulos y elipses con paleta de colores, se dibujan arrastrando, se mueven y cambian de tamaño con manijas, barra flotante para forma, color y eliminar
- [x] **3.7** Pasos: línea de tiempo de Stitch debajo de la pizarra (Reproducir deshabilitado hasta la Fase 4), agregar después del actual, duplicar, eliminar, reordenar arrastrando (dnd-kit) o con el menú, nombre, velocidad, pausa con segundos y consigna; hasta 30 pasos; mover un elemento sigue en los pasos siguientes que no cambiaban; ajustes en panel en celular
- [x] **3.8** Trayectorias de jugadores, arqueros y bocha: rectas con curva opcional (manija en la mitad, se guarda `via` en la posición y la sigue la animación), selector Ocultas / Este paso (con fantasma) / Todo el recorrido
- [x] **3.9** Plantillas: formaciones y armados de ejercicio fijos en el código (`templates.js`), con botón Plantillas, vista previa y Reemplazar/Agregar
- [x] **3.10** Guardado manual (botón y Ctrl+S) y automático 2 s después del último cambio en ejercicios ya creados; miniatura PNG 320×170 del paso 1 dibujada en una pizarra aparte en cada guardado
- [x] **3.11** Vista del editor en celular: herramientas en una fila que se desliza (como Stitch) para que la pizarra tenga lugar; celular acostado con barra en una fila, columna de herramientas a la izquierda y línea de tiempo en una fila

- [x] **3.12** Jugadores y bocha más chicos con selector Chico / Mediano / Grande; encuadre de la cancha (Entera, Mitad y, en césped, Línea de 23) guardado con el ejercicio y usado en el reproductor, la miniatura, el video y el PDF; "Pasar a…" desde la bocha y "Mover a…" desde un jugador (a un elemento, una zona con principio/medio/final o un punto), cada uno en un paso nuevo con su flecha
- [x] **3.13** Pizarra más grande en PC: los ajustes del paso (velocidad, pausa, nombre y consigna) pasan a una ventana que se abre con "Ajustes del paso" en la línea de tiempo
- [x] **3.14** Posesión de la bocha: al soltarla sobre un jugador queda asignada (aro naranja) y se mueve con él hasta un pase; "Soltar bocha"; "Pasar a…" y "Mover a…" arman varios movimientos en el mismo paso
- [x] **3.15** Panel del editor en dos secciones (Pizarra: deporte, cancha y tamaño; Ficha técnica) y 23 objetivos agrupados (Técnica, Táctica, Otros), con la migración V3
- [x] **3.16** Barra flotante de la selección que se arrastra desde una manija; el lugar se recuerda en el navegador y doble clic la vuelve arriba
- [x] **3.17** Visión del jugador: cono amarillo que se prende por jugador, con manijas para girarlo, alargarlo y abrirlo, y que gira en la animación
- [x] **3.18** Tamaños de jugadores y bocha: Chico 40 %, Mediano 55 %, Grande 75 % y Personalizado con barra
- [x] **3.19** Visión para tiros: los rivales tapan el cono (sombra) y se marca cuánto del arco rival se ve, con porcentaje
- [x] **3.20** Celular: sin zoom con doble toque (la vista se agrandaba y se corría)
- [x] **3.21** Selección múltiple: rectángulo arrastrando en un lugar vacío y Shift/Ctrl + clic; mover juntos, eliminar, duplicar, cambiar de equipo, alinear, repartir y espejar
- [x] **3.22** Textos de un solo paso: "Solo este paso" (por defecto en los nuevos) o "Todos los pasos" desde la barra del texto
- [x] **3.23** Líneas recta y curva: la recta arrastrando, la curva tocando sus puntos (Listo, doble toque o Enter); todo el ejercicio o solo un paso, lisa o punteada, color y grosor; mover, agregar y quitar puntos

## Fase 4 · Reproductor
- [x] **4.1** Motor de interpolación compartido (`playback.js`): arranque y frenada suaves, curvas por `via`, flechas que anuncian y se desvanecen, textos al llegar; vista previa con Reproducir en la pizarra del editor
- [x] **4.2** Modo video: play/pausa, barra de progreso, 0.5x–2x, bucle (reproductor en `/ejercicios/:id/ver`, con Ver desde la biblioteca y el editor)
- [x] **4.3** Modo paso a paso, cambio de modo sin perder posición, "Paso 3 de 7" (salta de paso en paso, con "Ver movimiento" para animar la llegada)
- [x] **4.4** Vistas desktop, tablet horizontal y celular (compacto como Stitch tablet debajo de `lg`; celular acostado con la cancha a todo el alto y un panel a la derecha)
- [x] **4.5** Modo presentación a pantalla completa (desktop + celular) 🔸 Wake Lock: la pantalla queda prendida mientras se presenta

## Fase 5 · Sesiones de entrenamiento
- [x] **5.1** Backend: entidad `TrainingSession` (título, fecha, deporte y categoría opcionales) con ejercicios ordenados, repetibles y de cualquier deporte; duración total calculada; CRUD con PUT de la lista completa
- [x] **5.2** Frontend: vistas desktop + celular (lista de sesiones en columna desde `xl`, fila que se desliza más chico), nueva sesión y editar datos en una ventana, eliminar con confirmación, agregar con un selector de la biblioteca (varios a la vez), reordenar arrastrando (dnd-kit) o con flechas, quitar con Deshacer; guardado al instante. Backend en desarrollo: la base se lee de `backend/.env` (Neon)
- [x] **5.3** Sesiones (2): bloques de texto entre los ejercicios (se ordenan con ellos) y una nota en cada ejercicio de la sesión, búsqueda y filtros por deporte y categoría, duplicar y descargar en PDF (datos, textos y cada ejercicio con su dibujo, ficha y nota). Migración V6. Los cambios de una sesión se guardan de a uno, en orden

## Fase 6 · Exportaciones
- [x] **6.1** Video MP4 con WebCodecs + Mediabunny desde "Exportar video" de la tarjeta: 1280×720 a 30 fps, velocidad 1x, franja con título y "Paso N de M", consigna en las pausas; ventana con progreso y Cancelar, al terminar Descargar y Compartir (si el dispositivo puede)
- [x] **6.2** Plan B con MediaRecorder (sin WebCodecs o sin códec para MP4): graba en tiempo real con aviso y pantalla prendida; MP4 si el navegador puede, si no WebM avisando antes que puede no abrirse en iPhone ni WhatsApp. En desarrollo se fuerza con `?video=grabar` o `?video=webm`
- [x] **6.3** "Exportar PDF" (A4 vertical, ficha arriba y 2 columnas, hasta 6 pasos por hoja) y "Exportar imagen" (una lámina PNG larga) desde la tarjeta: hoja blanca, dibujos con los colores de la app; cada paso quieto al llegar con sus flechas y el recorrido desde el anterior (con fantasma), número, nombre y consigna. Descargar y Compartir como el video

## Fase 7 · Despliegue
- [x] **7.1** Configuración para publicar: Vercel (`frontend/vercel.json`, `VITE_API_URL`), Render (`render.yaml` con Docker, memoria de Java para 512 MB) y Neon (rama `production` con base vacía). Guía en `docs/deploy.md`; crear las cuentas y cargar las variables queda a mano
- [x] **7.2** Flyway: `V1` con las tablas actuales, `V2` con índices de los ejercicios de una sesión, Hibernate en `validate`; en desarrollo la V1 se toma como aplicada. CORS de producción con la dirección de Vercel por variable
- [x] **7.3** Tests de integración del backend (auth, ejercicios, sesiones; Testcontainers con PostgreSQL 18), Vitest para la animación y el motor, regla `no-undef` en oxlint y GitHub Actions en cada push y pull request a `main`

## Fase 8 · Privacidad, cuenta y accesibilidad
- [x] **8.1** Páginas `/privacidad` (Ley 25.326, con sección de cookies) y `/terminos`, con los datos del responsable para completar en `legalInfo.js`
- [x] **8.2** Aviso de cookies informativo (la app no usa cookies, solo localStorage necesario) e íconos instalados con la app (sin Google Fonts)
- [x] **8.3** Términos aceptados en el registro (casilla sin marcar, obligatoria; fecha y versión en `users`, V4) y pedido a las cuentas que no los aceptaron. Perfil en `/perfil`: cambiar nombre, email y contraseña, cerrar sesión y dar de baja la cuenta (borra todo, con contraseña)
- [x] **8.4** Accesibilidad: texto alternativo en las miniaturas, "Saltar al contenido", un solo `main` por pantalla y la pizarra con teclado (Tab elige, flechas mueven). Revisión de patrones engañosos
- [x] **8.5** Accesibilidad (2): equipos granate y blanco por defecto con aviso de colores que se confunden, modo sol en el reproductor y la presentación, "reducir movimiento", anuncios del paso para lectores de pantalla, botones de 44 px con pantalla táctil y revisión con axe (nombres de los botones de pasos)
- [x] **8.6** Asistente de IA en el editor (botón Asistente, en el panel del costado en PC y en un panel de abajo en celular): el entrenador escribe qué quiere y arma la ficha y la pizarra (elementos, zonas, pasos con flechas y consignas); después se le piden cambios como en una charla, cada uno se deshace con Deshacer (ficha incluida), y trae un ejercicio guardado si se lo nombra. La charla se borra al salir. Gemini (`gemini-3.5-flash-lite`) por el formato de OpenAI, cambiable por configuración; 20 pedidos por entrenador por día (V7), los que fallan no cuentan
