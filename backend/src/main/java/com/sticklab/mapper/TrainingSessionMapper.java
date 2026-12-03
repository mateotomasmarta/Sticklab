package com.sticklab.mapper;

import org.springframework.stereotype.Component;

import com.sticklab.dto.TrainingSessionRequest;
import com.sticklab.dto.TrainingSessionResponse;
import com.sticklab.dto.TrainingSessionSummaryResponse;
import com.sticklab.model.TrainingSession;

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
                session.getItems().stream().map(item -> exerciseMapper.toSummary(item.getExercise())).toList(),
                session.getCreatedAt(),
                session.getUpdatedAt());
    }

    public TrainingSessionSummaryResponse toSummary(TrainingSession session) {
        return new TrainingSessionSummaryResponse(
                session.getId(),
                session.getTitle(),
                session.getDate(),
                session.getSport(),
                session.getCategory(),
                session.getItems().size(),
                session.getTotalMinutes(),
                session.getUpdatedAt());
    }
}
