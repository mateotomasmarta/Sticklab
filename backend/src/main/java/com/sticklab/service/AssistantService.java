package com.sticklab.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.sticklab.config.AssistantProperties;
import com.sticklab.dto.AssistantRequest;
import com.sticklab.dto.AssistantResponse;
import com.sticklab.dto.AssistantStatusResponse;
import com.sticklab.dto.ExerciseResponse;
import com.sticklab.exception.BusinessException;
import com.sticklab.exception.ResourceNotFoundException;
import com.sticklab.repository.AssistantUsageRepository;
import com.sticklab.service.ChatModelClient.AssistantUnavailableException;
import com.sticklab.service.ChatModelClient.Message;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Asistente de IA del editor: arma o cambia el ejercicio abierto según lo que pide el entrenador, y
 * puede traer uno de sus ejercicios guardados. Cada usuario tiene un límite de pedidos por día.
 */
@Service
public class AssistantService {

    /** El día del límite cambia a la medianoche de Argentina. */
    private static final ZoneId ZONE = ZoneId.of("America/Argentina/Buenos_Aires");
    /** Ejercicios guardados que se le muestran a la IA (los últimos modificados). */
    private static final int SAVED_EXERCISES = 100;

    private final AssistantProperties properties;
    private final AssistantUsageRepository usageRepository;
    private final ExerciseService exerciseService;
    private final ChatModelClient chatModel;
    private final ObjectMapper objectMapper;
    private final String systemPrompt;

    public AssistantService(AssistantProperties properties, AssistantUsageRepository usageRepository,
            ExerciseService exerciseService, ChatModelClient chatModel, ObjectMapper objectMapper) {
        this.properties = properties;
        this.usageRepository = usageRepository;
        this.exerciseService = exerciseService;
        this.chatModel = chatModel;
        this.objectMapper = objectMapper;
        try {
            this.systemPrompt = new ClassPathResource("assistant/system-prompt.md")
                    .getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    public AssistantStatusResponse status(UUID userId) {
        int used = usageRepository.count(userId, today());
        return new AssistantStatusResponse(properties.enabled(),
                Math.max(0, properties.dailyLimit() - used), properties.dailyLimit());
    }

    public AssistantResponse ask(UUID userId, AssistantRequest request) {
        if (!properties.enabled()) {
            throw new AssistantUnavailableException();
        }
        LocalDate day = today();
        int used = usageRepository.tryIncrement(userId, day, properties.dailyLimit())
                .orElseThrow(() -> new DailyLimitException(properties.dailyLimit()));
        try {
            Answer answer = answer(userId, request);
            return new AssistantResponse(answer.reply(), answer.exercise(), properties.dailyLimit() - used);
        } catch (RuntimeException ex) {
            // Un pedido que no se pudo responder no cuenta.
            usageRepository.decrement(userId, day);
            throw ex;
        }
    }

    private record Answer(String reply, JsonNode exercise) {
    }

    private Answer answer(UUID userId, AssistantRequest request) {
        List<Message> messages = new ArrayList<>();
        // Un solo mensaje de sistema: Gemini ignora los demás.
        messages.add(new Message("system", systemPrompt + "\n\n# Contexto\n\n" + context(userId, request)));
        if (request.history() != null) {
            request.history().forEach(turn -> messages.add(new Message(turn.role(), turn.text())));
        }
        messages.add(new Message("user", request.message()));

        JsonNode result = chatModel.completeJson(messages);
        ExerciseResponse reference = lookup(userId, result.path("lookup").asString(""));
        if (reference == null) {
            return toAnswer(result, null);
        }

        // Segunda vuelta con el ejercicio guardado que nombró el entrenador.
        JsonNode referenceJson = toJson(reference);
        messages.add(new Message("assistant", result.toString()));
        messages.add(new Message("user", "Este es el ejercicio guardado \"" + reference.title()
                + "\". Respondé mi pedido anterior: con useReference true si lo quiero tal cual, o con exercise "
                + "si quiero algo basado en él.\n" + referenceJson));
        JsonNode second = chatModel.completeJson(messages);
        if (second.path("useReference").asBoolean(false)) {
            return new Answer(reply(second), referenceJson);
        }
        return toAnswer(second, referenceJson);
    }

    /** El ejercicio pedido, si es un id de un ejercicio propio. */
    private ExerciseResponse lookup(UUID userId, String id) {
        if (id.isBlank()) return null;
        try {
            return exerciseService.get(userId, UUID.fromString(id.strip()));
        } catch (IllegalArgumentException | ResourceNotFoundException ex) {
            return null;
        }
    }

    /** Si la IA no devolvió un ejercicio pero había uno de referencia, se trae ese. */
    private Answer toAnswer(JsonNode result, JsonNode fallback) {
        JsonNode exercise = result.path("exercise");
        boolean valid = exercise.isObject() && exercise.path("animation").isObject();
        return new Answer(reply(result), valid ? exercise : fallback);
    }

    private static String reply(JsonNode result) {
        String reply = result.path("reply").asString("").strip();
        return reply.isEmpty() ? "Listo." : reply;
    }

    /** Lo que la IA necesita saber además del pedido: deporte, ejercicio abierto y ejercicios guardados. */
    private String context(UUID userId, AssistantRequest request) {
        String saved = exerciseService.search(userId, null, null, null, null).stream()
                .limit(SAVED_EXERCISES)
                .map(exercise -> exercise.id() + " | " + exercise.title() + " | " + exercise.sport())
                .collect(Collectors.joining("\n"));
        JsonNode current = request.exercise();
        return "Deporte del ejercicio abierto: " + request.sport() + "\n\n"
                + "Ejercicio abierto ahora en el editor (puede estar vacío):\n"
                + (current == null ? "{}" : current.toString()) + "\n\n"
                + "Ejercicios guardados del entrenador (id | título | deporte):\n"
                + (saved.isEmpty() ? "(ninguno)" : saved);
    }

    private JsonNode toJson(ExerciseResponse exercise) {
        Map<String, Object> sheet = new LinkedHashMap<>();
        sheet.put("title", exercise.title());
        sheet.put("sport", exercise.sport());
        sheet.put("objective", exercise.objective());
        sheet.put("category", exercise.category());
        sheet.put("durationMinutes", exercise.durationMinutes());
        sheet.put("description", exercise.description());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("sheet", sheet);
        result.put("animation", exercise.animation());
        return objectMapper.valueToTree(result);
    }

    private static LocalDate today() {
        return LocalDate.now(ZONE);
    }

    /** Ya usó todos los pedidos del día. HTTP 429. */
    static class DailyLimitException extends BusinessException {
        DailyLimitException(int limit) {
            super(HttpStatus.TOO_MANY_REQUESTS, "Límite diario",
                    "Ya usaste los " + limit + " pedidos de hoy al asistente. Mañana podés seguir.");
        }
    }
}
