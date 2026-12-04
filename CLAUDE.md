# StickLab

App web para que entrenadores de **hockey sobre patines** y **hockey sobre césped** planifiquen ejercicios de forma didáctica en una pizarra táctica 2D animada, los reproduzcan dentro de la app y los exporten a video. Uso: un club o pocos entrenadores. Debe funcionar en PC, tablet y celular (responsive y táctil).

## Cómo trabajar en este proyecto

- **No tomar decisiones por cuenta propia.** Ante cualquier decisión técnica o de diseño (librerías, estructura de datos, nombres, arquitectura, UX, etc.), consultar antes de avanzar.
- Para cada decisión, presentar las opciones con:
  - **Pros** de cada una
  - **Contras** de cada una
  - **Cuál se recomienda y por qué**
- Esperar la respuesta antes de escribir o modificar código.
- Si durante el trabajo surge algo no previsto, frenar y consultar en lugar de resolverlo solo.
- Antes de arrancar cada tarea de [TAREAS.md](TAREAS.md), plantear juntas todas sus dudas.
- Al cerrar cada tarea: actualizar `TAREAS.md` y hacer **un commit por tarea**, con aprobación previa. Por ahora se trabaja directo en `main`.
- Textos de la interfaz en español rioplatense (ver el design system).

## Decisiones tomadas

- **Monorepo:** `backend/` (Spring Boot) y `frontend/` (React) en este repositorio.
- **Orden de construcción:** primero todo el backend del MVP y después el frontend (cambiado el 3/12 desde "por partes completas"). Ver [TAREAS.md](TAREAS.md).
- **Frontend vista por vista:** cada vista se construye extrayendo el Tailwind CSS de su diseño de Stitch, en [docs/diseno/](docs/diseno/) (`sticklab_design_system.md` y un `code.html` por vista y dispositivo).

## Stack

### Frontend
- React + **JavaScript** + Vite (npm, Node 24 LTS). Sin TypeScript (decidido el 3/12): archivos `.js` y `.jsx` (`.jsx` los que tienen componentes)
- Tailwind CSS v4 (plugin `@tailwindcss/vite`) con `@tailwindcss/forms`. Los tokens del design system están en `frontend/src/index.css` (`@theme`) con **los mismos nombres que la config de Stitch**, así las clases de los HTML se copian tal cual: `bg-dark-surface-container`, `text-dark-on-surface`, `text-body-md`, `p-gutter-md`, `rounded-lg`, `font-display`, `duration-state-change`. Solo modo oscuro (el prefijo `dark-` es parte del nombre)
- Fuentes con Fontsource (Alata, Instrument Sans, Spline Sans Mono), importadas en `main.jsx`. Íconos Material Symbols Outlined desde Google Fonts, con el componente `Icon` (`<Icon name="play_arrow" />`). Su CSS se importa en `index.css` dentro de la capa `base` de Tailwind: si va en un `<link>` fija todos los íconos en 24px y las clases `text-[20px]` no tienen efecto
- React Router para las rutas, con **data router** (`createBrowserRouter` en `App.jsx`, necesario para `useBlocker`). **Rutas en español** (las ve el usuario): `/ingresar`, `/biblioteca`, `/sesiones`, `/ejercicios/nuevo`, `/ejercicios/:id` (editor de un ejercicio existente), `/ejercicios/:id/ver` (reproductor). El editor, el reproductor y el login van sin la navegación general; biblioteca y sesiones van dentro de `AppLayout`
- **Llamadas a la API:** `apiFetch` (`src/lib/api.js`, sobre `fetch`) agrega el token y convierte los errores ProblemDetail en `ApiError` (`status`, `title`, mensaje = `detail`, `fieldErrors`; `status` 0 = sin conexión). Datos del servidor con **TanStack Query** (`src/lib/queryClient.js`; no reintenta los 4xx). En desarrollo `/api` pasa por el proxy de Vite (`VITE_PROXY_TARGET`, por defecto `http://localhost:8080`); en producción la URL del backend va en `VITE_API_URL`
- **Sesión:** store de Zustand (`features/auth/authStore.js`) guardado en localStorage (`sticklab-auth`: token, vencimiento y usuario). `RequireAuth` envuelve las rutas con sesión: sin sesión manda a `/ingresar` recordando la página (`state.from`) y, con token guardado, muestra la app y lo verifica con `GET /api/users/me`. Un 401 o un token vencido cierran la sesión con el aviso "Tu sesión venció, ingresá de nuevo". `GuestOnly` envuelve `/ingresar`: con sesión vuelve a la página pedida
- **Formularios:** estado con `useState` (sin librería; se reevalúa para la ficha del ejercicio). Validación propia antes de enviar, con los mismos mensajes que el backend, debajo de cada campo; los errores del backend sin campo van en un aviso arriba del botón. Campos en `src/components/` (ver Componentes base)
- **Componentes base** (`src/components/`, nombres en inglés). Catálogo con todas las variantes en http://localhost:5173/componentes (solo en desarrollo, no entra en el build):
  - Botones, **un componente por estilo**: `PrimaryButton` (verde), `AccentButton` (naranja), `SecondaryButton` (gris con borde), con `size` md 48px / sm 40px, `icon`, `loading` y `to` para links; `IconButton` y `GhostIconButton` (solo ícono, sm/md/lg = 36/40/44px, `label` obligatorio); `RoundButton` y `PlayButton` (controles de reproducción, lg para presentación). La lógica común está en `ButtonBase` y las clases en `buttonStyles.js`
  - Selección y etiquetas: `SegmentedControl`, `FilterChip`, `Tag` (soft/solid, `mono`), `Avatar`
  - Formularios: `TextField`, `SearchField`, `SelectField`, `NumberField`, `TextArea`, con `size` md (login) / sm (ficha compacta) y `error`; base común `Field` + `fieldStyles.js`
  - Contenedores: `Card`, `Menu` + `MenuItem` (`danger` para Eliminar; `disabled` + `hint` para "Próximamente") + `MenuDivider`, `Callout` (borde naranja: consigna o pausa), `ConfirmDialog` (usa `<dialog>`; `danger` para borrar), `BottomSheet` (panel que sube desde abajo, también con `<dialog>`)
  - Avisos flotantes: `toast.success(...)` / `toast.error(...)` (`src/lib/toast.js`), que se muestran en `Toaster` (una vez, en `App.jsx`)
- **Biblioteca** (`features/exercises/`): filtros resueltos por el backend y guardados en la URL (`/biblioteca?q=&deporte=&objetivo=&categoria=`, con los valores del enum); la búsqueda espera 300 ms. Etiquetas en español de los enums en `features/exercises/labels.js`. Exportar video y PDF aparecen deshabilitados ("Próximamente") hasta la Fase 6. La tarjeta muestra `thumbnail` o, si no hay, la cancha vacía del deporte
- **Editor provisorio** (`features/editor/pages/EditorPage.jsx`, tarea 2.5): edita la ficha; la pizarra es la cancha vacía hasta la Fase 3. Lógica de la ficha en `features/exercises/sheet.js` (vacía, desde/hacia la API, validación con los mensajes del backend) y campos en `ExerciseSheetFields` (tarea 3.5b): título, deporte (Césped/Patines, escala la pizarra y se puede deshacer), objetivo, categoría, duración y descripción. La barra de arriba muestra solo el título (en celular, segunda fila con "Ficha técnica" y Deshacer/Rehacer). Un ejercicio nuevo se crea en la base al primer Guardar (POST y pasa a `/ejercicios/:id` sin perder el historial); después es PUT. Se guardan la ficha, la animación del store (leída con `parseAnimation`) y la miniatura. **Guardado** (tarea 3.10): botón Guardar, Ctrl+S (también desde un campo) y **automático** 2 s después del último cambio, solo si el ejercicio ya existe (el primero se guarda a mano porque pide título), la ficha es válida y no hay un arrastre en curso. El botón muestra "Guardado" sin cambios pendientes. Si el automático falla avisa una vez y no reintenta hasta el próximo cambio. **Miniatura** (`board/thumbnail.js` y `ThumbnailStage`): el paso 1 con zonas, flechas y elementos, en la cancha acostada, dibujado en una pizarra aparte de 640×340 y pasado a PNG de 320×170 en cada guardado La ficha va en un panel lateral desde `lg` y abajo en `BottomSheet` (se abre con `?ficha=1`, así "atrás" lo cierra). Con cambios sin guardar, `useBlocker` pide confirmar y `beforeunload` avisa al cerrar la pestaña. `useMediaQuery` (`src/lib/`) para decidir PC o celular en JS
  - Las piezas propias del editor, el reproductor y las sesiones (herramientas, miniaturas de pasos, lista ordenable, barra de progreso) se arman en sus fases
- **Reproductor** (`features/player/`, tarea 4.2): `/ejercicios/:id/ver`, como en Stitch. Se entra con "Ver" del menú de la tarjeta de la biblioteca y del editor (botón en la barra, solo si el ejercicio ya existe; manda `state.from` y "Volver" regresa al editor, si no a la biblioteca). Barra de arriba con volver, título, deporte y "Paso N de M"; pizarra de solo lectura (`PlayerBoard`, con `FrameContent`) y **modo video** (`VideoControls`): barra de progreso de tiempo continuo con una marca por paso (P1, P2…; sin etiquetas con más de 10 pasos) en el momento en que se llega a cada uno, reproducir/pausar (también con espacio), "00:12 / 00:28", velocidad 0.5x a 2x y "Repetir en bucle" (apagado por defecto). Velocidad y bucle se recuerdan en el navegador (`playerSettings.js`, localStorage `sticklab-player`). El reloj es `usePlayback` (requestAnimationFrame; sin bucle se frena al final y Reproducir vuelve a empezar). En las pausas se ve la consigna abajo de la pizarra
  - **Paso a paso** (tarea 4.3, `StepControls`): selector Video / Paso a paso arriba (en la barra desde `md`; abajo del título, a todo el ancho, en celular, donde el deporte y "Paso N de M" van debajo del título). El modo va en la URL (`?modo=pasos`, Video por defecto; cambia sin sumar historial). Anterior y Siguiente **saltan** al paso (quieto, en el momento en que se llega); en el último Siguiente pasa a "Volver a empezar" ("Reiniciar" en celular) y en el primero Anterior se apaga. "Ver movimiento" anima cómo se llega al paso actual desde el anterior (`playRange` de `usePlayback`, a la velocidad elegida) y se frena. Fila de pasos como en Stitch (número y nombre, "Inicio" el primero y "Paso N" sin nombre; en celular solo el número), el actual con borde verde. La consigna se ve siempre que el paso está quieto. Teclado: flechas para anterior/siguiente y espacio para "Ver movimiento" (en video, espacio reproduce o pausa)
  - **Vistas** (tarea 4.4): desde `lg`, como Stitch desktop. Debajo de `lg` (tablet y celular parado), compacto como Stitch tablet: volver solo con ícono, título más chico, controles de video más bajos (velocidad sin la palabra, botón "Bucle") y fila de pasos más angosta; desde `md` la barra de arriba va en una fila. **Celular acostado** (`isLandscape`, como en el editor): la cancha a todo el alto y un panel de 256 px a la derecha con volver, título, deporte y paso, selector de modo y los controles (`StepControls stacked`: fila de pasos arriba y botones con ícono abajo)
  - **Cambio de modo sin perder la posición**: a paso a paso se pausa y queda en el paso que se ve (si iba a mitad de un movimiento, ya llegado); a video queda pausado en ese momento
- **Carpetas por funcionalidad:** `src/features/<auth|exercises|sessions|editor|player>/` (páginas, componentes y API de cada una), `src/components/` (compartidos: `Icon`, `LogoMark`…), `src/layouts/` (`AppLayout`, `ProfileMenu`), `src/lib/` (utilidades)
- Layout: barra lateral de 240px desde `lg` (1024px) y barra inferior fija de 64px por debajo, como en Stitch. "Perfil" abre un menú con nombre, email y "Cerrar sesión" (no hay pantalla de perfil). La tarjeta de usuario muestra nombre y email (no se guarda el club)
- **Logo** (`components/Logo.jsx`): PNG con fondo transparente recortados de `docs/diseno/logo_original.jpg` (en `src/assets/`). `LogoMark` es solo el dibujo, para los lugares chicos (barra lateral, celular), con el nombre en texto al lado; `LogoFull` es el logo completo con "StickLab" y va en el login en lugar del título. Favicon: el dibujo en `public/favicon.png`
- Oxlint (`npm run lint`) y Prettier con orden de clases de Tailwind (`npm run format`)
- react-konva para la pizarra (canvas 2D, drag & drop, mouse y touch)
- **Pizarra** (`features/editor/board/`, tarea 3.3): `Board` mide su contenedor (ResizeObserver) y dibuja con Konva la cancha entera, lo más grande posible. `courtView` decide la vista: acostada, o **parada si el espacio es más alto que ancho** (el arco de la izquierda queda abajo: se ataca hacia arriba); solo se gira el dibujo, los datos no cambian. `Court` dibuja en metros con las medidas reglamentarias (césped FIH; patines World Skate: esquinas de 3 m, línea de gol a 3 m del fondo, área 9 × 5,40 m, penal 5,40 m, tiro libre directo 7,40 m, círculo central de 3 m) y los colores de Stitch; grosores en píxeles (`strokeScaleEnabled={false}`). Alrededor hay un margen (`COURTS[sport].margin`: 3 m césped, 2 m patines) donde también se pueden poner elementos. Sin zoom por ahora. Césped: líneas de 23 m lisas y marcas del córner corto (las de afuera, a 10 m de cada palo, cortas)
- **Elementos en la pizarra** (tarea 3.4): `courtView.toScreen/toWorld` pasan de metros a píxeles y vuelta. Los elementos se dibujan en píxeles (`ElementShape`; un jugador mide 36 px, 30 px si la pizarra es chica), así no dependen de la escala. Jugadores, arqueros (color del equipo, 'ARQ' y borde grueso), bocha y conos quedan siempre derechos; vallas y mini arcos giran con la cancha; los textos, derechos con su giro
  - Herramientas (`tools.js`, `ToolPalette`): Mover, Equipo A, Equipo B, Arquero (sale del Equipo A), Bocha, Conos, Vallas, Mini arco, Texto y Zona (esta no se arrastra desde el botón), más el color de cada equipo. **Tocar una herramienta la deja elegida** y cada toque en la cancha agrega uno (hasta elegir otra, Mover o Escape); **arrastrarla hasta la cancha** lo suelta ahí (eventos de puntero, anda con el dedo). En PC, panel izquierdo (`layout="grid"`); en celular parado, cajón abajo con Ocultar y **una sola fila que se desliza de costado** (`layout="row"`, herramientas y flechas con nombre corto; los colores fijos a la derecha; `touch-pan-x` para que el dedo deslice la fila y arrastre hacia la cancha)
  - Los jugadores nuevos llevan el siguiente número libre de su equipo. Al tocar un elemento se selecciona y aparece la **barra flotante** (`SelectionBar`) arriba de la pizarra: equipo, número, texto del paso actual, eliminar. Vallas, mini arcos y textos muestran una manija de giro (imán cada 15°). Supr/Retroceso borra y Escape vuelve a Mover
  - **Flechas** (tarea 3.5, `board/arrows.js` y `ArrowShape`): sección "Flechas" de la paleta (Pase, Conducción, Desplazamiento, Tiro; en celular una fila del cajón). Con una elegida se dibuja **arrastrando** en la cancha (más corta que 16 px no se crea). Imán: las puntas se pegan al centro de jugadores, arqueros, bocha, conos y mini arcos (se guardan como puntos, no siguen al elemento) y se dibujan acortadas hasta su borde. La que sale de un jugador o arquero toma su equipo. Estilos de Stitch: pase clara lisa, conducción verde ondulada, desplazamiento gris punteada (las tres con el color del equipo si tienen), tiro naranja más gruesa (siempre naranja). Van debajo de los elementos
  - Una flecha seleccionada (con Mover) tiene manijas en el inicio, el final y el medio (curvarla; cerca del medio vuelve a quedar recta). Su barra flotante cambia tipo y equipo (Libre/A/B, salvo el tiro), endereza y elimina. `selectedId` sirve para elementos, zonas y flechas del paso actual (`selectSelectedArrow`, `selectSelectedZone`)
  - **Zonas** (tarea 3.6, `board/zones.js` y `ZoneShape`): botón Zona en Elementos. Se dibujan arrastrando de una esquina a la otra (más chica que 12 px no se crea), sombreadas (16 %) y con borde punteado, debajo de flechas y elementos, alineadas a la cancha (sin giro). Con Mover se seleccionan, se arrastran (sin salir de la cancha y su margen) y tienen manijas en las cuatro esquinas para el tamaño. Su barra flotante cambia forma (Rectángulo/Elipse) y color, y elimina
  - **Pasos** (tarea 3.7, `StepTimeline` y `StepSettings`): debajo de la pizarra, como en Stitch. Controles anterior / Reproducir (vista previa, desde la 4.1) / siguiente y "Paso 1 / 4"; fila de tarjetas (número, "· Pausa", velocidad o "Inicio", nombre o "Paso N") que se reordena arrastrando con **dnd-kit** (mouse, dedo manteniendo apretado, teclado con espacio); menú ⋮ del paso actual: Mover antes/después, Duplicar (con sus flechas), Eliminar (sin confirmar: se deshace). "+ Paso" agrega después del actual copiándolo y pasa a él. En PC, en la misma sección: Velocidad (deshabilitada en el primero), "Pausa con texto" con segundos (0,5 a 30, se guardan al salir del campo), Nombre del paso y Consigna. En celular, controles en una fila y los ajustes en un `BottomSheet` ("Ajustes del paso" del menú ⋮, `?paso=1`). Al deshacer, el paso actual sigue siendo el mismo paso
  - **Trayectorias** (tarea 3.8, `Trails`): de jugadores, arqueros y bocha (`TRAIL_TYPES`), línea de puntos del color del equipo (naranja la bocha), debajo de flechas y elementos. Selector "Trayectorias" (`trails` del store, no se guarda): Ocultas, Este paso (de dónde viene cada uno, con un fantasma al 30 %; por defecto) y Todo (el recorrido de todos los pasos, los del paso actual más marcados). En celular va en el menú ⋮. Con Mover, el elemento seleccionado que se movió en el paso muestra una manija en la mitad de su recorrido para curvarlo (cerca del medio vuelve a recto) y la barra flotante tiene "Enderezar recorrido"
  - **Plantillas** (tarea 3.9, `templates.js` y `TemplatesDialog`): fijas en el código, por deporte. Formaciones del Equipo A (patines 1-2-1, 2-2, 1-1-2; césped 4-3-3, 1-3-3-3, 4-4-2) con la opción "Un equipo / Los dos" (el B espejado; con los dos, cada equipo se achica a su mitad) y armados de ejercicio (patines 2 contra 1, 3 contra 2, rondo 4 contra 2; césped salida desde el fondo, córner corto a favor y en contra, rondo). Solo traen jugadores numerados, arqueros, bocha y conos, en metros sobre la cancha acostada (el A ataca a la derecha). Botón "Plantillas" arriba de la paleta en PC y en la segunda fila de la barra en celular, y "Empezar con una plantilla" sobre la pizarra vacía; se abren con `?plantillas=1` (ventana centrada en PC, `BottomSheet` en celular), cada una con un dibujo chico. Si ya hay elementos pregunta Reemplazar (quita los elementos; flechas y zonas quedan) o Agregar (los números repetidos pasan al siguiente libre). `applyTemplate` del store pone los elementos en todos los pasos en un solo paso de deshacer
  - **Celular acostado** (tarea 3.11; `isLandscape`: orientación horizontal, alto de hasta 500 px y menos de `lg`): barra de arriba en una fila con íconos (ficha, plantillas, deshacer, rehacer) y Guardar; herramientas en una columna angosta de íconos a la izquierda que se desliza (`layout="column"`, colores abajo); línea de tiempo en una sola fila (`StepTimeline dense`: controles, pasos y acciones; el menú ⋮ se abre hacia arriba y se desliza). Tablet y celular parado usan la distribución de dos filas
  - **Vista previa** (tarea 4.1): Reproducir de la línea de tiempo anima el ejercicio en la misma pizarra, desde el paso actual (desde el principio si es el último). `previewTime` del store (segundos, o null al editar); el bucle es `usePreviewLoop` (requestAnimationFrame) y la pizarra dibuja `frameAt` con `FrameContent` (sin manijas). La consigna sale abajo de la pizarra en las pausas (`PreviewInstruction`). Pausar, tocar la cancha, elegir un paso o herramienta, seleccionar o cualquier cambio la cortan y vuelve a editar el paso que se veía
  - Arrastrar, girar y escribir en un campo de la barra cuentan como un solo paso de deshacer. El store tiene `tool`, `selectedId` y `stepIndex` (paso que se edita, con `setStepIndex`)
- Zustand para el estado del editor, con deshacer/rehacer (`features/editor/editorStore.js`, tarea 3.2): un store global `useEditorStore` que `load(ejercicio)` reinicia al abrir el editor. Tiene la ficha, la animación, la miniatura, lo último guardado (para `selectDirty`) y el historial propio (sin zundo): fotos de `{ sport, animation }`, hasta 100, que se mantienen al guardar y se pierden al salir. Entran la pizarra y el cambio de deporte (que escala todo); la ficha no (sus campos ya deshacen con Ctrl+Z del navegador). `change(fn)` para un cambio; `beginChange` / `changeLive(fn)` / `endChange` para que un arrastre sea un solo paso. Botones Deshacer/Rehacer arriba del panel de herramientas en PC y en la segunda fila de la barra en celular; atajos Ctrl+Z, Ctrl+Y y Ctrl+Shift+Z fuera de los campos
- Animación por keyframes con interpolación propia (sin librerías pesadas). **Motor** (`features/editor/playback.js`, tarea 4.1), compartido por la vista previa, el reproductor y la exportación: `frameAt(animation, segundos)` devuelve el paso (justo al final de un paso cuenta ese paso, quieto: el segundo 0 es el paso 1 aunque no tenga pausa), si se mueve o está en pausa, posiciones, textos y flechas con opacidad. Movimiento con arranque y frenada suaves (`easeInOut` cúbica), recto o curvo por `via`, giro por el lado corto. Las flechas de un paso anuncian lo que sigue: se ven mientras está quieto y se desvanecen en el primer 40 % del movimiento al siguiente. Los textos cambian al llegar. La miniatura usa el mismo cuadro (`frameAt(animation, 0)`)
- **Formato de la animación** (`features/editor/animation.js`, tarea 3.1): constantes, funciones para crearla y modificarla sin mutar (para Zustand y deshacer), `parseAnimation` (lee lo guardado, incluido `{}`, descarta lo inválido y completa lo que falta), `scaleToSport` y duraciones
  - `{ version: 1, teams: { A: { color }, B: { color } }, elements: [{ id, type, team?, number? }], zones: [{ id, shape, color, x, y, width, height }], steps: [{ id, name, instruction, speed, pauseSeconds, positions: { [id]: { x, y, rotation, via? } }, texts: { [id]: '…' }, arrows: [{ id, kind, team?, from, to, via? }] }] }`
  - Coordenadas en **metros** con (0, 0) arriba a la izquierda de la cancha acostada (patines 40×20, césped 91,4×55); se aceptan posiciones en el margen alrededor (negativas o más allá del largo/ancho). Giro en grados
  - **Cada paso es una foto completa**: guarda posición y giro de todos los elementos, y la animación interpola de un paso al siguiente. Un paso nuevo copia el anterior. Hasta 30 pasos (`MAX_STEPS`). Mover un elemento o cambiar un texto en un paso sigue en los pasos siguientes donde estaba igual (hasta el primero donde ya era distinto)
  - El recorrido que **llega** a un paso es recto, o curvo si la posición tiene `via` (punto por donde pasa en la mitad; curva cuadrática, la misma cuenta que las flechas). El motor de la Fase 4 lo sigue. Al mover un elemento, las curvas se corren para acompañar (entera si se mueven las dos puntas del recorrido, a la mitad si se mueve una)
  - Los elementos están en todos los pasos: `player` (equipo y número), `goalkeeper` (equipo), `ball`, `cone`, `hurdle` (valla), `miniGoal` y `text`, cuyo contenido puede cambiar por paso (`texts`)
  - Las **flechas son de cada paso y solo dibujo** (`pass`, `dribble`, `run`, `shot`): el movimiento sale de las posiciones. `team` (opcional) es el equipo de quien la hace (sin él, flecha libre); `via` (opcional) es el punto por donde pasa en su mitad si es curva (curva cuadrática). Las **zonas** son fijas, de todo el ejercicio: rectángulo (`x`, `y` es la esquina de arriba a la izquierda) o elipse que lo ocupa (`shape`: `rect`/`ellipse`), con un color de `ZONE_COLORS` (`color`: naranja por defecto, verde, azul, rojo, blanco) y lado mínimo de 0,5 m
  - Colores de equipo de una paleta (`TEAM_COLORS`, se guarda el id; por defecto A verde y B azul). El naranja queda para bocha, conos y tiro
  - Duración: el movimiento de un paso dura 2 s a 1x dividido la velocidad (0.5x, 1x, 1.5x, 2x); el primer paso no tiene movimiento (es la posición inicial). Paso con pausa (`pauseSeconds`, por defecto 3): después de llegar se frena mostrando la consigna (`instruction`). `name` es el nombre corto de la línea de tiempo
  - Al cambiar de deporte, todo se escala proporcionalmente a la cancha nueva
- Video generado en el navegador: WebCodecs + Mediabunny (render frame por frame a MP4). Si el navegador no soporta WebCodecs, usar MediaRecorder como plan B
- PDF generado en el navegador: Konva exporta cada paso a PNG y jsPDF arma el documento

### Backend
- Spring Boot 4.2 (Spring Security 7, Hibernate 7, Jackson 3) + Spring Security (JWT) + JPA
- Maven (con wrapper `mvnw`), Java 21
- Configuración en `application.yml` con perfiles `dev` (por defecto) y `prod`; en prod los secretos se leen de variables de entorno
- Arquitectura en 3 capas: controller → service → repository
  - El controller nunca accede al repository directamente
  - Las entidades JPA no salen del service; el controller trabaja solo con DTOs (mappers)
  - Validaciones de formato (`@Valid`) en el controller y reglas de negocio en el service
  - Excepciones lanzadas en el service y traducidas a HTTP en un `@ControllerAdvice`
- Paquete base: `com.sticklab`
- Subpaquetes: `controller`, `service`, `repository`, `model`, `dto`, `mapper`, `security`, `exception`, `config`
- Código (clases, campos, endpoints) en **inglés**; mensajes para el usuario en **español rioplatense**
- IDs **UUID** en todas las entidades
- DTOs como `record`; mappers escritos **a mano** (`@Component`), sin MapStruct
- Errores con **ProblemDetail (RFC 9457)**: `title` y `detail` en español; los errores de validación agregan `errors` (campo → mensaje). Excepciones de negocio heredan de `BusinessException`
- Auth: registro abierto (nombre, email, contraseña de 8 a 72 caracteres con BCrypt), el registro devuelve token igual que el login. JWT HS256 firmado con `sticklab.jwt.secret` (`JWT_SECRET` en prod), dura 7 días, sin refresh token, viaja en `Authorization: Bearer`. Validación con Spring OAuth2 Resource Server; el `sub` del token es el id del usuario
- API bajo `/api`: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/users/me`
- Ejercicios (`/api/exercises`, siempre del usuario logueado; uno ajeno responde 404):
  - `GET /api/exercises?q=&sport=&objective=&category=`: listado resumido (sin animación), sin paginar, últimos modificados primero. `q` busca en el título sin distinguir mayúsculas ni tildes (columna `search_title`)
  - `GET /{id}`, `POST` (201), `PUT /{id}` (ficha + animación juntas), `DELETE /{id}` (204, definitivo), `POST /{id}/duplicate` (201, "Título (copia)")
  - Obligatorios: `title` y `sport`. Opcionales: `objective`, `category`, `durationMinutes` (1 a 240) y `description` (hasta 2000 caracteres; no viene en el listado). Enums en inglés (`FIELD`/`ROLLER`, `PASSING`, `U16`…); las etiquetas en español las pone el frontend
  - `animation` es un objeto JSON (JSONB) de hasta 500.000 caracteres; si no viene, se guarda `{}`. El backend no revisa su estructura: la define y la valida el frontend (ver "Formato de la animación")
  - `thumbnail`: miniatura PNG chica (~320×170) como data URL (`data:image/png;base64,...`, hasta 300.000 caracteres), columna `text`. Viaja en el PUT junto con la ficha y la animación, viene en el listado y se copia al duplicar. La genera el editor en cada guardado (tarea 3.10); sin miniatura es `null`
- Sesiones (`/api/training-sessions`, del usuario logueado; una ajena responde 404):
  - `GET` (listado resumido: cantidad de ejercicios y minutos totales; orden por fecha desc, sin fecha al final), `GET /{id}` (con los ejercicios en orden), `POST` (201), `PUT /{id}`, `DELETE /{id}` (204)
  - `exerciseIds` es la lista completa y ordenada: agregar, quitar y reordenar se hace con el PUT. Un ejercicio puede repetirse y puede ser de otro deporte; solo se aceptan ejercicios propios
  - Obligatorio solo `title`. `totalMinutes` es la suma de las duraciones cargadas
  - Al borrar un ejercicio, la base lo quita de las sesiones (`ON DELETE CASCADE`)
- CORS: orígenes en `sticklab.cors.allowed-origins` (`CORS_ALLOWED_ORIGINS` en prod)

### Base de datos
- PostgreSQL
- El contenido de la animación de cada ejercicio (elementos, keyframes) se guarda como JSONB
- Postgres 17. Las tablas las crea y actualiza Hibernate (`ddl-auto=update`); se revisa antes del deploy (Fase 7)

### Desarrollo local
- **Sin Docker** (decidido el 4/12): se levanta con comandos. `npm run dev` en la raíz levanta backend (`.\mvnw.cmd spring-boot:run`) y frontend (Vite) juntos con `concurrently` (`package.json` de la raíz; la primera vez `npm install` en la raíz y en `frontend/`). Frenar con Ctrl+C. El frontend recarga solo; los cambios del backend necesitan volver a correr el comando
- Base local: el **PostgreSQL 17 instalado en la PC** (servicio `postgresql-x64-17`, puerto 5432) con base y usuario `sticklab` (contraseña `sticklab`, solo desarrollo; ver `application-dev.yml`). En la PC también hay un PostgreSQL 16 en el 5433 que el proyecto no usa
- Frontend: http://localhost:5173; Backend: http://localhost:8080 (salud: `/actuator/health`)
- Solo queda `backend/Dockerfile`, para el deploy del backend (Render arma Java con Docker en sus servidores; no hace falta Docker en la PC)

### Hosting (planes gratuitos)
- Frontend: Vercel o Netlify
- Backend: Render o Koyeb
- DB: **Neon** (decidido el 4/12)

## Funcionalidades del MVP

### Cuentas y biblioteca
1. Registro y login de entrenadores (JWT)
2. Ficha del ejercicio: título, deporte, objetivo, categoría/edad, duración y descripción
3. Biblioteca de ejercicios propios con búsqueda y filtros (deporte, objetivo, categoría)
4. Duplicar ejercicio
5. Sesiones de entrenamiento que agrupan varios ejercicios en orden

### Editor (pizarra táctica 2D)
6. Cancha de patines (~40×20 m, con vallas) y de césped (91,4×55 m). Coordenadas en metros reales, escaladas a la pantalla
7. Plantillas de formaciones para arrancar un ejercicio
8. Elementos: jugadores de dos equipos con colores y números, arquero, bocha, conos, vallas y mini arcos
9. Flechas estándar: pase, conducción, desplazamiento sin bocha y tiro, cada una con su estilo
10. Zonas sombreadas para marcar espacios
11. Animación por pasos (keyframes), con velocidad por paso y pausas con texto
12. Trayectorias visibles de jugadores y bocha
13. Deshacer y rehacer

### Reproductor
14. Reproductor integrado en la app para ver el ejercicio animado, con dos modos:
    - **Modo video:** reproducción continua de principio a fin, con play/pausa, barra de progreso para adelantar o retroceder, control de velocidad (0.5x, 1x, 1.5x, 2x) y opción de repetir en bucle
    - **Modo paso a paso:** avanza un paso por vez con botones anterior/siguiente; cada paso anima la transición y se detiene mostrando su texto o consigna
    - Se puede cambiar de modo en cualquier momento sin perder la posición actual
    - Indicador del paso actual (ej. "Paso 3 de 7")
15. Modo presentación: el reproductor a pantalla completa, con controles grandes y táctiles para usar en la cancha

### Salidas
16. Exportar el ejercicio animado a video MP4
17. Exportar la ficha a PDF o imagen, con un dibujo por paso
