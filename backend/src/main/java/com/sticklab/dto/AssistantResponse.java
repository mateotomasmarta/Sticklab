package com.sticklab.dto;

import tools.jackson.databind.JsonNode;

/**
 * Respuesta del asistente.
 *
 * @param reply     el mensaje para el entrenador
 * @param exercise  cómo tiene que quedar el ejercicio ({@code { sheet, animation }}), o null si no cambia
 * @param remaining pedidos que le quedan hoy
 */
public record AssistantResponse(String reply, JsonNode exercise, int remaining) {
}
