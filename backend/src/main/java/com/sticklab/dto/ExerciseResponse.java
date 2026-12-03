package com.sticklab.dto;

import java.time.Instant;
import java.util.UUID;

import com.sticklab.model.Category;
import com.sticklab.model.Intensity;
import com.sticklab.model.Objective;
import com.sticklab.model.Sport;

import tools.jackson.databind.JsonNode;

/** Ejercicio completo: ficha + animación. Se usa al abrirlo en el editor o el reproductor. */
public record ExerciseResponse(
        UUID id,
        String title,
        Sport sport,
        Objective objective,
        Category category,
        Integer players,
        Integer durationMinutes,
        Intensity intensity,
        String materials,
        JsonNode animation,
        String thumbnail,
        Instant createdAt,
        Instant updatedAt) {
}
