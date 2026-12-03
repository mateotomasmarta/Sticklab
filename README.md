# StickLab

Pizarra táctica 2D animada para entrenadores de hockey sobre patines y hockey sobre césped: planificar ejercicios, reproducirlos en la app y exportarlos a video o PDF.

## Estructura

```
backend/    API en Spring Boot 4.2 (Java 21, Maven)
frontend/   App en React + TypeScript + Vite + Tailwind v4
```

## Cómo levantarlo

Requisito: Docker Desktop abierto.

```
docker compose watch
```

Levanta Postgres 17, el backend y el frontend. El backend se reconstruye con cada cambio en `backend/src` o `backend/pom.xml`; los cambios en `frontend/src` se ven al instante en el navegador.

- Frontend: http://localhost:5173
- Backend: http://localhost:8080 — salud en http://localhost:8080/actuator/health
- Postgres: `localhost:5432` (base, usuario y contraseña `sticklab`, solo desarrollo)

Para frenar: `Ctrl+C` (no cerrar la terminal de golpe) y luego `docker compose down` (los datos quedan en el volumen `db-data`; `docker compose down -v` los borra).

## Documentación

- [CLAUDE.md](CLAUDE.md): especificación, stack y forma de trabajo
- [TAREAS.md](TAREAS.md): plan de tareas y avance

## Frontend sin Docker

```
cd frontend
npm install
npm run dev        # servidor de desarrollo
npm run lint       # Oxlint
npm run format     # Prettier
npm run build      # build de producción
```
