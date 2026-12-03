package com.sticklab.service;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sticklab.dto.TrainingSessionRequest;
import com.sticklab.dto.TrainingSessionResponse;
import com.sticklab.dto.TrainingSessionSummaryResponse;
import com.sticklab.exception.ResourceNotFoundException;
import com.sticklab.mapper.TrainingSessionMapper;
import com.sticklab.model.Exercise;
import com.sticklab.model.TrainingSession;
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

    @Transactional(readOnly = true)
    public List<TrainingSessionSummaryResponse> list(UUID ownerId) {
        return sessionRepository.findAllByOwnerWithExercises(ownerId).stream()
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

    private TrainingSessionResponse save(UUID ownerId, TrainingSession session, TrainingSessionRequest request) {
        sessionMapper.applyRequest(request, session);
        session.replaceExercises(resolveExercises(ownerId, request.exerciseIds()));
        return sessionMapper.toResponse(sessionRepository.saveAndFlush(session));
    }

    /** Convierte los ids en ejercicios del usuario, en el mismo orden y con repeticiones. */
    private List<Exercise> resolveExercises(UUID ownerId, List<UUID> exerciseIds) {
        if (exerciseIds.isEmpty()) {
            return List.of();
        }
        Map<UUID, Exercise> byId = exerciseRepository.findByOwnerIdAndIdIn(ownerId, new HashSet<>(exerciseIds))
                .stream()
                .collect(Collectors.toMap(Exercise::getId, Function.identity()));
        return exerciseIds.stream()
                .map(id -> {
                    Exercise exercise = byId.get(id);
                    if (exercise == null) {
                        throw new ResourceNotFoundException(EXERCISE_NOT_FOUND);
                    }
                    return exercise;
                })
                .toList();
    }

    private TrainingSession findOwned(UUID ownerId, UUID sessionId) {
        return sessionRepository.findByIdAndOwnerId(sessionId, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException(NOT_FOUND));
    }
}
