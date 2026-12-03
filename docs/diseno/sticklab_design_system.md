---
name: "StickLab — Sistema de Diseño Táctico"
description: "Sistema de diseño en modo oscuro para StickLab, aplicación web táctica para entrenadores de hockey sobre patines y hockey sobre césped."
---

## Overview

StickLab es una herramienta táctica profesional para entrenadores de clubes de hockey sobre patines y hockey sobre césped en Argentina. Su estética combina la precisión de una pizarra técnica con la energía del deporte: superficies oscuras profundas de alto contraste para que la cancha 2D brille como protagonista, controles táctiles amplios pensados para usarse con el dedo al borde de la pista o del sintético, y acentos de color con significado claro según la disciplina y la acción.

## Colors

El sistema parte del modo oscuro por defecto para maximizar la legibilidad de la pizarra táctica tanto en interiores como bajo luz natural en la cancha. Los colores de marca se mantienen intactos junto a roles semánticos de alto contraste:

- **Verde Césped (`verde-cesped`):** Color principal de marca y referencia directa al hockey sobre césped (`#1F9D55`). Se usa en la identidad, estados activos de césped y acciones principales de confirmación.
- **Azul Pista (`azul-pista`):** Color secundario asociado al hockey sobre patines (`#2563EB`), pistas cubiertas y controles de navegación o equipo B.
- **Naranja Acción (`naranja-accion`):** Acento de alta visibilidad (`#F97316`) reservado para llamados a la acción clave (Nuevo ejercicio, Guardar, Play) y la bocha en la pizarra.
- **Superficies oscuras:** Neutros profundos con un matiz verde-pizarra sutil (`#0F1510` a `#303630`), evitando el negro puro para prevenir halación del texto claro.

```yaml
colors:
  verde-cesped: "#1F9D55"
  on-verde-cesped: "#00210C"
  azul-pista: "#2563EB"
  on-azul-pista: "#FFFFFF"
  naranja-accion: "#F97316"
  on-naranja-accion: "#1C0800"
  dark:
    primary: "#6ADD8D"
    on-primary: "#003919"
    primary-container: "#2BA55C"
    on-primary-container: "#002910"
    secondary: "#B4C5FF"
    on-secondary: "#002A78"
    secondary-container: "#0053DB"
    on-secondary-container: "#CDD7FF"
    tertiary: "#FFB690"
    on-tertiary: "#552100"
    tertiary-container: "#EC6A06"
    on-tertiary-container: "#3E1600"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0F1510"
    on-background: "#DEE4DB"
    surface: "#0F1510"
    surface-dim: "#0F1510"
    surface-bright: "#343B34"
    surface-container-lowest: "#0A100A"
    surface-container-low: "#171D18"
    surface-container: "#1B211B"
    surface-container-high: "#252C26"
    surface-container-highest: "#303630"
    on-surface: "#DEE4DB"
    surface-variant: "#3E4A3F"
    on-surface-variant: "#BDCABC"
    outline: "#879487"
    outline-variant: "#3E4A3F"
    inverse-surface: "#DEE4DB"
    inverse-on-surface: "#2C322C"
    inverse-primary: "#006D37"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

Se utiliza una combinación técnica y deportiva de alta legibilidad en pantallas chicas y bajo sol directo: **Alata** para titulares de impacto y nombres de ejercicios, **Instrument Sans** para toda la interfaz funcional, fichas y controles, y **Spline Sans Mono** para tiempos, duraciones, velocidades (`1.5x`) y dorsales numéricos con `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Alata"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

El sistema emplea una grilla fluida con ritmo estricto de `4px` / `8px`. En escritorio (`>= 1024px`), la aplicación organiza la navegación en una barra lateral izquierda fija (`240px`) dejando el área principal para la biblioteca, sesiones o el editor de pizarra. En celular (`< 768px`), la barra lateral se reemplaza por una barra de navegación inferior fija con áreas táctiles mínimas de `48px` de altura. El Editor de Ejercicio y el Modo Presentación maximizan el área útil de la pizarra 2D.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

La jerarquía visual en modo oscuro se construye mediante **capas tonales** (`surface` -> `surface-container-low` -> `surface-container` -> `surface-container-high`) combinadas con bordes sutiles de `1px` en `outline-variant` cuando es necesario delimitar paneles tácticos, tarjetas de ejercicios o barras de herramientas flotantes. No se utilizan sombras pesadas ni desenfoques decorativos sobre los controles de la pizarra.

## Shapes

Bordes redondeados limpios y amigables al tacto: botones y campos de entrada con `12px` (`md`), tarjetas de ejercicios y paneles laterales con `16px` (`lg`), y chips de filtro, dorsales de jugadores y controles de reproducción con `9999px` (`full`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Las transiciones son rápidas y precisas, pensadas para responder al instante en cancha. Los cambios de estado en botones y herramientas responden en `100ms`, mientras que paneles plegables y menús inferiores despliegan en `220ms` con desaceleración suave. La reproducción de pasos en la pizarra anima únicamente `transform` y `opacity`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Todos los textos de la interfaz están redactados en **español rioplatense (Argentina)**, con voseo natural cuando corresponde y terminología propia del hockey local: *bocha*, *arco*, *cancha*, *pista*, *césped*, *patines*, *categoría*, *entrenamiento*.

- **Tono:** Directo, claro y práctico para el entrenador con poco tiempo antes o durante la práctica.
- **Mayúsculas:** Tipo oración (*Sentence case*) en botones, títulos y etiquetas.
- **Acciones:** Verbos concretos orientados al resultado (`Ingresar`, `Nuevo ejercicio`, `Guardar`, `Exportar video`, `Agregar ejercicio de la biblioteca`).
- **Números y tiempos:** Formato `12 min`, `45 min total`, `Paso 1/4`, `1.0x` con `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
