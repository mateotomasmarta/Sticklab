package com.sticklab.dto;

import java.util.List;

import com.sticklab.model.Sport;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

/**
 * Pedido al asistente.
 *
 * @param message  lo que escribió el entrenador
 * @param sport    deporte del ejercicio abierto
 * @param exercise el ejercicio como está ahora en el editor: {@code { sheet, animation }}
 * @param history  la charla hasta ahora (lo último), para entender "agregá uno más"
 */
public record AssistantRequest(
        @NotBlank(message = "Escribí qué querés armar.")
        @Size(max = 2000, message = "El pedido puede tener hasta 2000 caracteres.")
        String message,

        @NotNull(message = "Falta el deporte.")
        Sport sport,

        JsonNode exercise,

        @Size(max = 20, message = "La charla es demasiado larga.")
        List<@NotNull @Valid Turn> history) {

    /** Un mensaje anterior de la charla: {@code user} (el entrenador) o {@code assistant}. */
    public record Turn(
            @NotNull @Pattern(regexp = "user|assistant") String role,
            @NotBlank @Size(max = 4000) String text) {
    }
}
