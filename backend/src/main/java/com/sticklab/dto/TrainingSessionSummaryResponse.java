package com.sticklab.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.sticklab.model.Category;
import com.sticklab.model.Sport;

/** Sesión para el listado: sin la lista de ejercicios, con su cantidad y duración total. */
public record TrainingSessionSummaryResponse(
        UUID id,
        String title,
        LocalDate date,
        Sport sport,
        Category category,
        int exerciseCount,
        int totalMinutes,
        Instant updatedAt) {
}
