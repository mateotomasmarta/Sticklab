package com.sticklab.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.sticklab.model.Category;
import com.sticklab.model.Sport;

/**
 * Sesión completa. {@code items}: ejercicios (con su nota) y bloques de texto en orden; {@code exercises}: solo
 * los ejercicios, en orden (un ejercicio repetido aparece varias veces).
 */
public record TrainingSessionResponse(
        UUID id,
        String title,
        LocalDate date,
        Sport sport,
        Category category,
        int totalMinutes,
        List<ExerciseSummaryResponse> exercises,
        List<TrainingSessionItemResponse> items,
        Instant createdAt,
        Instant updatedAt) {
}
