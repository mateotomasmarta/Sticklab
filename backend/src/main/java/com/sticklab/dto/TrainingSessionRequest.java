package com.sticklab.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.sticklab.model.Category;
import com.sticklab.model.Sport;
import com.sticklab.model.TrainingSession;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Datos para crear o reemplazar una sesión. {@code exerciseIds} es la lista completa y ordenada;
 * un mismo id puede repetirse. Si no se manda, la sesión queda sin ejercicios.
 */
public record TrainingSessionRequest(
        @NotBlank(message = "Ingresá un título.")
        @Size(max = TrainingSession.TITLE_MAX_LENGTH, message = "El título puede tener hasta 150 caracteres.")
        String title,

        LocalDate date,

        Sport sport,

        Category category,

        @Size(max = 50, message = "Una sesión puede tener hasta 50 ejercicios.")
        List<@NotNull(message = "Hay un ejercicio sin id.") UUID> exerciseIds) {

    public TrainingSessionRequest {
        title = title != null ? title.trim() : null;
        exerciseIds = exerciseIds != null ? exerciseIds : List.of();
    }
}
