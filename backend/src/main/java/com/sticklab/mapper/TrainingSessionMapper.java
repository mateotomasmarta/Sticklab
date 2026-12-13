package com.sticklab.mapper;

import org.springframework.stereotype.Component;

import com.sticklab.dto.TrainingSessionItemResponse;
import com.sticklab.dto.TrainingSessionRequest;
import com.sticklab.dto.TrainingSessionResponse;
import com.sticklab.dto.TrainingSessionSummaryResponse;
import com.sticklab.model.TrainingSession;
import com.sticklab.model.TrainingSessionItem;

@Component
public class TrainingSessionMapper {

    private final ExerciseMapper exerciseMapper;

    public TrainingSessionMapper(ExerciseMapper exerciseMapper) {
        this.exerciseMapper = exerciseMapper;
    }

    /** Copia los datos de la sesión (no la lista de ejercicios, que arma el service). */
    public void applyRequest(TrainingSessionRequest request, TrainingSession session) {
        session.setTitle(request.title());
        session.setDate(request.date());
        session.setSport(request.sport());
        session.setCategory(request.category());
    }

    public TrainingSessionResponse toResponse(TrainingSession session) {
        return new TrainingSessionResponse(
                session.getId(),
                session.getTitle(),
                session.getDate(),
                session.getSport(),
                session.getCategory(),
                session.getTotalMinutes(),
                session.getItems().stream()
                        .filter(item -> !item.isText())
                        .map(item -> exerciseMapper.toSummary(item.getExercise()))
                        .toList(),
                session.getItems().stream().map(this::toItem).toList(),
                session.getCreatedAt(),
                session.getUpdatedAt());
    }

    private TrainingSessionItemResponse toItem(TrainingSessionItem item) {
        return item.isText()
                ? new TrainingSessionItemResponse("TEXT", null, item.getText(), null)
                : new TrainingSessionItemResponse("EXERCISE", exerciseMapper.toSummary(item.getExercise()), null,
                        item.getNote());
    }

    public TrainingSessionSummaryResponse toSummary(TrainingSession session) {
        return new TrainingSessionSummaryResponse(
                session.getId(),
                session.getTitle(),
                session.getDate(),
                session.getSport(),
                session.getCategory(),
                session.getExerciseCount(),
                session.getTotalMinutes(),
                session.getUpdatedAt());
    }
}
