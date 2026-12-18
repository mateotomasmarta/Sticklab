package com.sticklab.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Asistente de IA del editor ({@code sticklab.assistant.*}). Habla con cualquier IA que acepte el formato
 * de chat de OpenAI (Gemini, DeepSeek…): cambiar de proveedor es cambiar la URL, la clave y el modelo.
 *
 * @param baseUrl         URL base de la API, sin {@code /chat/completions}
 * @param apiKey          clave; vacía si el asistente no está configurado
 * @param model           modelo
 * @param fallbackModel   modelo de respaldo si el principal está saturado; vacío para no usar
 * @param reasoningEffort cuánto piensa ({@code low}, {@code medium}…); vacío para no mandarlo
 * @param dailyLimit      pedidos por usuario por día
 * @param timeout         cuánto se espera la respuesta
 */
@ConfigurationProperties("sticklab.assistant")
public record AssistantProperties(String baseUrl, String apiKey, String model, String fallbackModel,
        String reasoningEffort,
        int dailyLimit, Duration timeout) {

    public boolean enabled() {
        return apiKey != null && !apiKey.isBlank();
    }
}
