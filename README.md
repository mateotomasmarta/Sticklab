# StickLab

Pizarra táctica 2D animada para entrenadores de hockey sobre patines y hockey sobre césped: planificar ejercicios, reproducirlos en la app y exportarlos a video o PDF.

## Estructura

```
backend/    API en Spring Boot 4.2 (Java 21, Maven)
frontend/   App en React + JavaScript + Vite + Tailwind v4
```

## Cómo levantarlo

Requisitos: Node 24, Java 21 o más nuevo y PostgreSQL 17 corriendo en `localhost:5432` con la base y el usuario `sticklab` (contraseña `sticklab`, solo desarrollo).

La primera vez:

```
npm install
npm install --prefix frontend
```

Después, desde la raíz:

```
npm run dev
```

Levanta el backend y el frontend juntos en la misma terminal (los mensajes de cada uno salen con `back` o `front` adelante). Los cambios en `frontend/src` se ven al instante; los del backend necesitan frenar (`Ctrl+C`) y volver a correr `npm run dev`.

- Frontend: http://localhost:5173
- Backend: http://localhost:8080 — salud en http://localhost:8080/actuator/health

## Documentación

- [CLAUDE.md](CLAUDE.md): especificación, stack y forma de trabajo
- [TAREAS.md](TAREAS.md): plan de tareas y avance

## Comandos del frontend

```
cd frontend
npm install
npm run dev        # servidor de desarrollo
npm run lint       # Oxlint
npm run format     # Prettier
npm run build      # build de producción
```
