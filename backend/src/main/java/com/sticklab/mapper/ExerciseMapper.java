package com.sticklab.mapper;

import org.springframework.stereotype.Component;

import com.sticklab.dto.ExerciseRequest;
import com.sticklab.dto.ExerciseResponse;
import com.sticklab.dto.ExerciseSummaryResponse;
import com.sticklab.model.Exercise;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
public class ExerciseMapper {

    private static final String EMPTY_ANIMATION = "{}";

    private final ObjectMapper objectMapper;

    public ExerciseMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    /** Copia todos los datos del pedido sobre la entidad (crear o reemplazar). */
    public void applyRequest(ExerciseRequest request, Exercise exercise) {
        exercise.setTitle(request.title());
        exercise.setSport(request.sport());
        exercise.setObjective(request.objective());
        exercise.setCategory(request.category());
        exercise.setDurationMinutes(request.durationMinutes());
        exercise.setDescription(request.description());
        exercise.setAnimation(toJson(request.animation()));
        exercise.setThumbnail(request.thumbnail());
    }

    /** Copia todo de un ejercicio a otro (para duplicar), salvo el título. */
    public void copyContent(Exercise source, Exercise target) {
        target.setSport(source.getSport());
        target.setObjective(source.getObjective());
        target.setCategory(source.getCategory());
        target.setDurationMinutes(source.getDurationMinutes());
        target.setDescription(source.getDescription());
        target.setAnimation(source.getAnimation());
        target.setThumbnail(source.getThumbnail());
    }

    public ExerciseResponse toResponse(Exercise exercise) {
        return new ExerciseResponse(
                exercise.getId(),
                exercise.getTitle(),
                exercise.getSport(),
                exercise.getObjective(),
                exercise.getCategory(),
                exercise.getDurationMinutes(),
                exercise.getDescription(),
                objectMapper.readTree(exercise.getAnimation()),
                exercise.getThumbnail(),
                exercise.getCreatedAt(),
                exercise.getUpdatedAt());
    }

    public ExerciseSummaryResponse toSummary(Exercise exercise) {
        return new ExerciseSummaryResponse(
                exercise.getId(),
                exercise.getTitle(),
                exercise.getSport(),
                exercise.getObjective(),
                exercise.getCategory(),
                exercise.getDurationMinutes(),
                exercise.getThumbnail(),
                exercise.getUpdatedAt());
    }

    private String toJson(JsonNode animation) {
        if (animation == null || animation.isNull()) {
            return EMPTY_ANIMATION;
        }
        return objectMapper.writeValueAsString(animation);
    }
}
