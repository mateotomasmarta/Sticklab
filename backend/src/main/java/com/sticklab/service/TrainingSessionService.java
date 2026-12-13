package com.sticklab.service;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sticklab.dto.TrainingSessionItemRequest;
import com.sticklab.dto.TrainingSessionRequest;
import com.sticklab.dto.TrainingSessionResponse;
import com.sticklab.dto.TrainingSessionSummaryResponse;
import com.sticklab.exception.InvalidFieldException;
import com.sticklab.exception.ResourceNotFoundException;
import com.sticklab.mapper.TrainingSessionMapper;
import com.sticklab.model.Category;
import com.sticklab.model.Exercise;
import com.sticklab.model.Sport;
import com.sticklab.model.TrainingSession;
import com.sticklab.model.TrainingSessionItem;
import com.sticklab.repository.ExerciseRepository;
import com.sticklab.repository.TrainingSessionRepository;
import com.sticklab.repository.UserRepository;

/**
 * Sesiones de entrenamiento. Cada entrenador solo ve las suyas y solo puede incluir sus propios ejercicios;
 * una sesión ajena se trata igual que una inexistente (404).
 */
@Service
public class TrainingSessionService {

    private static final String NOT_FOUND = "La sesión no existe.";
    private static final String EXERCISE_NOT_FOUND = "Alguno de los ejercicios elegidos no existe.";
    private static final String INVALID_ITEM = "Cada elemento de la sesión tiene que ser un ejercicio o un texto.";
    private static final String COPY_SUFFIX = " (copia)";

    private final TrainingSessionRepository sessionRepository;
    private final ExerciseRepository exerciseRepository;
    private final UserRepository userRepository;
    private final TrainingSessionMapper sessionMapper;

    public TrainingSessionService(TrainingSessionRepository sessionRepository, ExerciseRepository exerciseRepository,
            UserRepository userRepository, TrainingSessionMapper sessionMapper) {
        this.sessionRepository = sessionRepository;
        this.exerciseRepository = exerciseRepository;
        this.userRepository = userRepository;
        this.sessionMapper = sessionMapper;
    }

    /**
     * Sesiones del usuario, filtradas: {@code text} busca en el título sin distinguir mayúsculas ni tildes;
     * {@code sport} y {@code category}, iguales (null: todas). Son pocas por usuario: se filtra en memoria.
     */
    @Transactional(readOnly = true)
    public List<TrainingSessionSummaryResponse> list(UUID ownerId, String text, Sport sport, Category category) {
        String normalized = text == null || text.isBlank() ? null : Exercise.normalizeForSearch(text);
        return sessionRepository.findAllByOwnerWithExercises(ownerId).stream()
                .filter(session -> normalized == null
                        || Exercise.normalizeForSearch(session.getTitle()).contains(normalized))
                .filter(session -> sport == null || sport == session.getSport())
                .filter(session -> category == null || category == session.getCategory())
                .map(sessionMapper::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public TrainingSessionResponse get(UUID ownerId, UUID sessionId) {
        return sessionMapper.toResponse(findOwned(ownerId, sessionId));
    }

    @Transactional
    public TrainingSessionResponse create(UUID ownerId, TrainingSessionRequest request) {
        TrainingSession session = new TrainingSession(userRepository.getReferenceById(ownerId));
        return save(ownerId, session, request);
    }

    @Transactional
    public TrainingSessionResponse update(UUID ownerId, UUID sessionId, TrainingSessionRequest request) {
        return save(ownerId, findOwned(ownerId, sessionId), request);
    }

    @Transactional
    public void delete(UUID ownerId, UUID sessionId) {
        sessionRepository.delete(findOwned(ownerId, sessionId));
    }

    /** Copia datos, ejercicios (con sus notas) y textos con el título "Título (copia)", "Título (copia 2)", etc. */
    @Transactional
    public TrainingSessionResponse duplicate(UUID ownerId, UUID sessionId) {
        TrainingSession source = findOwned(ownerId, sessionId);
        TrainingSession copy = new TrainingSession(source.getOwner());
        copy.setTitle(copyTitle(ownerId, source.getTitle()));
        copy.setDate(source.getDate());
        copy.setSport(source.getSport());
        copy.setCategory(source.getCategory());
        for (TrainingSessionItem item : source.getItems()) {
            if (item.isText()) {
                copy.addText(item.getText());
            } else {
                copy.addExercise(item.getExercise(), item.getNote());
            }
        }
        return sessionMapper.toResponse(sessionRepository.saveAndFlush(copy));
    }

    private TrainingSessionResponse save(UUID ownerId, TrainingSession session, TrainingSessionRequest request) {
        sessionMapper.applyRequest(request, session);
        Map<UUID, Exercise> exercises = resolveExercises(ownerId, request.items());
        session.clearItems();
        for (TrainingSessionItemRequest item : request.items()) {
            if (item.exerciseId() != null) {
                session.addExercise(exercises.get(item.exerciseId()), item.note());
            } else {
                session.addText(item.text());
            }
        }
        return sessionMapper.toResponse(sessionRepository.saveAndFlush(session));
    }

    /**
     * Revisa que cada ítem sea un ejercicio o un texto (no las dos cosas ni ninguna) y trae los ejercicios
     * del usuario por id. Si alguno no es suyo o no existe, 404.
     */
    private Map<UUID, Exercise> resolveExercises(UUID ownerId, List<TrainingSessionItemRequest> items) {
        for (TrainingSessionItemRequest item : items) {
            boolean exercise = item.exerciseId() != null;
            if (exercise == (item.text() != null) || (!exercise && item.note() != null)) {
                throw new InvalidFieldException("items", INVALID_ITEM);
            }
        }
        var ids = items.stream()
                .map(TrainingSessionItemRequest::exerciseId)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toCollection(HashSet::new));
        if (ids.isEmpty()) {
            return Map.of();
        }
        Map<UUID, Exercise> byId = exerciseRepository.findByOwnerIdAndIdIn(ownerId, ids)
                .stream()
                .collect(Collectors.toMap(Exercise::getId, Function.identity()));
        if (!byId.keySet().containsAll(ids)) {
            throw new ResourceNotFoundException(EXERCISE_NOT_FOUND);
        }
        return byId;
    }

    private String copyTitle(UUID ownerId, String originalTitle) {
        for (int n = 1; ; n++) {
            String suffix = n == 1 ? COPY_SUFFIX : " (copia " + n + ")";
            String base = originalTitle;
            int maxBase = TrainingSession.TITLE_MAX_LENGTH - suffix.length();
            if (base.length() > maxBase) {
                base = base.substring(0, maxBase).trim();
            }
            String candidate = base + suffix;
            if (!sessionRepository.existsByOwnerIdAndTitle(ownerId, candidate)) {
                return candidate;
            }
        }
    }

    private TrainingSession findOwned(UUID ownerId, UUID sessionId) {
        return sessionRepository.findByIdAndOwnerId(sessionId, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException(NOT_FOUND));
    }
}
