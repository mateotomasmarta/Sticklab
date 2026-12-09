package com.sticklab.model;

/** Objetivo principal del ejercicio. Las etiquetas en español (y los grupos) las pone el frontend. */
public enum Objective {
    // Técnica
    /** Pase. */
    PASSING,
    /** Recepción. */
    RECEIVING,
    /** Conducción. */
    DRIBBLING,
    /** Control y dominio de bocha. */
    BALL_CONTROL,
    /** Regate / 1 contra 1. */
    ONE_ON_ONE,
    /** Tiro / Remate. */
    SHOOTING,
    /** Definición. */
    FINISHING,
    /** Quite / Interceptación. */
    TACKLING,
    /** Juego aéreo (césped). */
    AERIAL,
    /** Patinaje (patines). */
    SKATING,

    // Táctica
    /** Táctica general. */
    TACTICS,
    /** Salida / Construcción. */
    BUILD_UP,
    /** Ataque posicional. */
    POSITIONAL_ATTACK,
    /** Contraataque. */
    COUNTER_ATTACK,
    /** Transiciones. */
    TRANSITIONS,
    /** Superioridad numérica. */
    OVERLOAD,
    /** Presión. */
    PRESSING,
    /** Defensa. */
    DEFENDING,
    /** Córner corto. */
    PENALTY_CORNER,
    /** Pelota parada / Tiro libre. */
    SET_PIECES,

    // Otros
    /** Arquero. */
    GOALKEEPING,
    /** Juego reducido. */
    SMALL_SIDED,
    /** Entrada en calor. */
    WARM_UP
}
