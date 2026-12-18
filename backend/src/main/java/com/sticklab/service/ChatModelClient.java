package com.sticklab.service;

import java.net.http.HttpClient;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.sticklab.config.AssistantProperties;
import com.sticklab.exception.BusinessException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Llama a la IA con el formato de chat de OpenAI ({@code POST /chat/completions}), que aceptan Gemini,
 * DeepSeek y otras. Pide la respuesta como un objeto JSON.
 */
@Component
public class ChatModelClient {

    private static final Logger log = LoggerFactory.getLogger(ChatModelClient.class);

    /** Un mensaje del chat: role {@code system}, {@code user} o {@code assistant}. */
    public record Message(String role, String content) {
    }

    private final AssistantProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public ChatModelClient(AssistantProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(HttpClient.newHttpClient());
        factory.setReadTimeout(properties.timeout());
        this.restClient = RestClient.builder()
                .baseUrl(properties.baseUrl())
                .requestFactory(factory)
                .defaultHeader("Authorization", "Bearer " + properties.apiKey())
                .build();
    }

    /** Manda la charla y devuelve el objeto JSON que respondió la IA. */
    public JsonNode completeJson(List<Message> messages) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("messages", messages);
        body.put("response_format", Map.of("type", "json_object"));
        if (properties.reasoningEffort() != null && !properties.reasoningEffort().isBlank()) {
            body.put("reasoning_effort", properties.reasoningEffort());
        }

        // Si el modelo está saturado, se prueba con el de respaldo.
        String raw = null;
        for (String model : models()) {
            body.put("model", model);
            raw = post(objectMapper.writeValueAsString(body));
            if (raw != null) break;
        }
        if (raw == null) throw new AssistantUnavailableException();

        JsonNode choice = objectMapper.readTree(raw).path("choices").path(0);
        String content = choice.path("message").path("content").asString("");
        if (!"stop".equals(choice.path("finish_reason").asString("")) || content.isBlank()) {
            log.warn("Respuesta incompleta de la IA: finish_reason={}", choice.path("finish_reason"));
            throw new AssistantUnavailableException();
        }
        try {
            return objectMapper.readTree(stripFence(content));
        } catch (RuntimeException ex) {
            log.warn("La IA no respondió JSON válido: {}", ex.getMessage());
            throw new AssistantUnavailableException();
        }
    }

    /** Saturada (503) o demasiados pedidos (429): pasa seguido y se arregla en segundos. */
    private static final long[] RETRY_DELAYS_MS = { 1500, 3000 };

    private List<String> models() {
        String fallback = properties.fallbackModel();
        return fallback == null || fallback.isBlank() ? List.of(properties.model())
                : List.of(properties.model(), fallback);
    }

    /** La respuesta, o null si el modelo sigue saturado después de los reintentos. */
    private String post(String json) {
        for (int attempt = 0; ; attempt++) {
            try {
                return restClient.post()
                        .uri("/chat/completions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(json)
                        .retrieve()
                        .body(String.class);
            } catch (RestClientResponseException ex) {
                int status = ex.getStatusCode().value();
                if (status == 503 || status == 429) {
                    if (attempt == RETRY_DELAYS_MS.length) {
                        log.warn("La IA sigue saturada ({})", status);
                        return null;
                    }
                    sleep(RETRY_DELAYS_MS[attempt]);
                    continue;
                }
                log.warn("La IA respondió {}: {}", status, ex.getResponseBodyAsString());
                throw new AssistantUnavailableException();
            } catch (RestClientException ex) {
                // Sin conexión o tiempo agotado.
                log.warn("La IA no respondió: {}", ex.getMessage());
                throw new AssistantUnavailableException();
            }
        }
    }

    private static void sleep(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AssistantUnavailableException();
        }
    }

    /** Algunas IA envuelven el JSON en ```json … ``` aunque se les pida solo JSON. */
    private static String stripFence(String content) {
        String text = content.strip();
        if (text.startsWith("```")) {
            text = text.substring(text.indexOf('\n') + 1);
            int end = text.lastIndexOf("```");
            if (end >= 0) text = text.substring(0, end);
        }
        return text;
    }

    /** La IA no está configurada o no pudo responder. HTTP 503. */
    public static class AssistantUnavailableException extends BusinessException {
        public AssistantUnavailableException() {
            super(HttpStatus.SERVICE_UNAVAILABLE, "Asistente no disponible",
                    "El asistente no pudo responder. Probá de nuevo en un rato.");
        }
    }
}
