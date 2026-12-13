package com.sticklab.dto;

import java.util.UUID;

import com.sticklab.model.TrainingSessionItem;

import jakarta.validation.constraints.Size;

/**
 * Un ítem de la sesión: un ejercicio ({@code exerciseId}, con {@code note} opcional) o un bloque de texto
 * ({@code text}). Los textos vacíos cuentan como no mandados.
 */
public record TrainingSessionItemRequest(
        UUID exerciseId,
        @Size(max = TrainingSessionItem.TEXT_MAX_LENGTH, message = "Un bloque de texto puede tener hasta 1000 caracteres.")
        String text,
        @Size(max = TrainingSessionItem.NOTE_MAX_LENGTH, message = "Una nota puede tener hasta 300 caracteres.")
        String note) {

    public TrainingSessionItemRequest {
        text = blankToNull(text);
        note = blankToNull(note);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
