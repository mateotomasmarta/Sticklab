package com.sticklab.dto;

/**
 * Un ítem de la sesión en orden: {@code type} "EXERCISE" (con {@code exercise} y {@code note} opcional) o
 * "TEXT" (con {@code text}).
 */
public record TrainingSessionItemResponse(
        String type,
        ExerciseSummaryResponse exercise,
        String text,
        String note) {
}
