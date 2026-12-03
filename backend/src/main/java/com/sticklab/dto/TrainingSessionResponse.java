package com.sticklab.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.sticklab.model.Category;
import com.sticklab.model.Sport;

/** Sesión completa con sus ejercicios en orden (un ejercicio repetido aparece varias veces). */
public record TrainingSessionResponse(
        UUID id,
        String title,
        LocalDate date,
        Sport sport,
        Category category,
        int totalMinutes,
        List<ExerciseSummaryResponse> exercises,
        Instant createdAt,
        Instant updatedAt) {
}
