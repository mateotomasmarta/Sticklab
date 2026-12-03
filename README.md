# StickLab

Pizarra táctica 2D animada para entrenadores de hockey sobre patines y hockey sobre césped: planificar ejercicios, reproducirlos en la app y exportarlos a video o PDF.

## Estructura

```
backend/    API en Spring Boot 4.2 (Java 21, Maven)
frontend/   App en React + TypeScript + Vite — pendiente (tarea 0.4)
```

## Cómo levantarlo

Requisito: Docker Desktop abierto.

```
docker compose watch
```

Levanta Postgres 17 y el backend, y reconstruye el backend con cada cambio en `backend/src` o `backend/pom.xml`.

- Backend: http://localhost:8080 — salud en http://localhost:8080/actuator/health
- Postgres: `localhost:5432` (base, usuario y contraseña `sticklab`, solo desarrollo)

Para frenar: `Ctrl+C` y luego `docker compose down` (los datos quedan en el volumen `db-data`; `docker compose down -v` los borra).

## Documentación

- [CLAUDE.md](CLAUDE.md): especificación, stack y forma de trabajo
- [TAREAS.md](TAREAS.md): plan de tareas y avance
