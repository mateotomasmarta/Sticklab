package com.sticklab.dto;

import java.time.Instant;
import java.util.UUID;

import com.sticklab.model.Category;
import com.sticklab.model.Intensity;
import com.sticklab.model.Objective;
import com.sticklab.model.Sport;

/** Ejercicio para el listado de la biblioteca: solo la ficha, sin la animación. */
public record ExerciseSummaryResponse(
        UUID id,
        String title,
        Sport sport,
        Objective objective,
        Category category,
        Integer players,
        Integer durationMinutes,
        Intensity intensity,
        String thumbnail,
        Instant updatedAt) {
}
