package com.sticklab.service;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sticklab.dto.ExerciseRequest;
import com.sticklab.dto.ExerciseResponse;
import com.sticklab.dto.ExerciseSummaryResponse;
import com.sticklab.exception.ResourceNotFoundException;
import com.sticklab.mapper.ExerciseMapper;
import com.sticklab.model.Category;
import com.sticklab.model.Exercise;
import com.sticklab.model.Objective;
import com.sticklab.model.Sport;
import com.sticklab.repository.ExerciseRepository;
import com.sticklab.repository.ExerciseSpecifications;
import com.sticklab.repository.UserRepository;

/**
 * Biblioteca de ejercicios. Cada entrenador solo ve y modifica sus propios ejercicios:
 * un ejercicio ajeno se trata igual que uno inexistente (404).
 */
@Service
public class ExerciseService {

    private static final String NOT_FOUND = "El ejercicio no existe.";
    private static final String COPY_SUFFIX = " (copia)";

    private final ExerciseRepository exerciseRepository;
    private final UserRepository userRepository;
    private final ExerciseMapper exerciseMapper;

    public ExerciseService(ExerciseRepository exerciseRepository, UserRepository userRepository,
            ExerciseMapper exerciseMapper) {
        this.exerciseRepository = exerciseRepository;
        this.userRepository = userRepository;
        this.exerciseMapper = exerciseMapper;
    }

    /** Ejercicios del usuario, últimos modificados primero, con búsqueda por título y filtros opcionales. */
    @Transactional(readOnly = true)
    public List<ExerciseSummaryResponse> search(UUID ownerId, String text, Sport sport, Objective objective,
            Category category) {
        String normalizedText = text == null ? null : Exercise.normalizeForSearch(text);
        Specification<Exercise> spec = Specification.allOf(
                ExerciseSpecifications.ownedBy(ownerId),
                ExerciseSpecifications.titleContains(normalizedText),
                ExerciseSpecifications.hasSport(sport),
                ExerciseSpecifications.hasObjective(objective),
                ExerciseSpecifications.hasCategory(category));
        return exerciseRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "updatedAt")).stream()
                .map(exerciseMapper::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public ExerciseResponse get(UUID ownerId, UUID exerciseId) {
        return exerciseMapper.toResponse(findOwned(ownerId, exerciseId));
    }

    @Transactional
    public ExerciseResponse create(UUID ownerId, ExerciseRequest request) {
        Exercise exercise = new Exercise(userRepository.getReferenceById(ownerId));
        exerciseMapper.applyRequest(request, exercise);
        return exerciseMapper.toResponse(exerciseRepository.saveAndFlush(exercise));
    }

    @Transactional
    public ExerciseResponse update(UUID ownerId, UUID exerciseId, ExerciseRequest request) {
        Exercise exercise = findOwned(ownerId, exerciseId);
        exerciseMapper.applyRequest(request, exercise);
        return exerciseMapper.toResponse(exerciseRepository.saveAndFlush(exercise));
    }

    @Transactional
    public void delete(UUID ownerId, UUID exerciseId) {
        exerciseRepository.delete(findOwned(ownerId, exerciseId));
    }

    /** Copia ficha y animación con el título "Título (copia)", "Título (copia 2)", etc. */
    @Transactional
    public ExerciseResponse duplicate(UUID ownerId, UUID exerciseId) {
        Exercise source = findOwned(ownerId, exerciseId);
        Exercise copy = new Exercise(source.getOwner());
        copy.setTitle(copyTitle(ownerId, source.getTitle()));
        exerciseMapper.copyContent(source, copy);
        return exerciseMapper.toResponse(exerciseRepository.saveAndFlush(copy));
    }

    private Exercise findOwned(UUID ownerId, UUID exerciseId) {
        return exerciseRepository.findByIdAndOwnerId(exerciseId, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException(NOT_FOUND));
    }

    private String copyTitle(UUID ownerId, String originalTitle) {
        for (int n = 1; ; n++) {
            String suffix = n == 1 ? COPY_SUFFIX : " (copia " + n + ")";
            String base = originalTitle;
            int maxBase = Exercise.TITLE_MAX_LENGTH - suffix.length();
            if (base.length() > maxBase) {
                base = base.substring(0, maxBase).trim();
            }
            String candidate = base + suffix;
            if (!exerciseRepository.existsByOwnerIdAndTitle(ownerId, candidate)) {
                return candidate;
            }
        }
    }
}
