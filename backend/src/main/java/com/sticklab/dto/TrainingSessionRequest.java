package com.sticklab.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.sticklab.model.Category;
import com.sticklab.model.Sport;
import com.sticklab.model.TrainingSession;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Datos para crear o reemplazar una sesión. {@code items} es la lista completa y ordenada de ejercicios
 * (con nota) y bloques de texto; un mismo ejercicio puede repetirse. {@code exerciseIds} es la forma anterior
 * (solo ejercicios) y se usa si no viene {@code items}. Sin ninguna, la sesión queda vacía.
 */
public record TrainingSessionRequest(
        @NotBlank(message = "Ingresá un título.")
        @Size(max = TrainingSession.TITLE_MAX_LENGTH, message = "El título puede tener hasta 150 caracteres.")
        String title,

        LocalDate date,

        Sport sport,

        Category category,

        @Size(max = 50, message = "Una sesión puede tener hasta 50 ejercicios.")
        List<@NotNull(message = "Hay un ejercicio sin id.") UUID> exerciseIds,
        @Size(max = 60, message = "Una sesión puede tener hasta 60 ejercicios y textos.")
        List<@NotNull(message = "Hay un elemento vacío en la sesión.") @Valid TrainingSessionItemRequest> items) {

    public TrainingSessionRequest {
        title = title != null ? title.trim() : null;
        exerciseIds = exerciseIds != null ? exerciseIds : List.of();
        if (items == null) {
            items = exerciseIds.stream().map(id -> new TrainingSessionItemRequest(id, null, null)).toList();
        }
    }
}
