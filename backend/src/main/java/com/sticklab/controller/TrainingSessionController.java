package com.sticklab.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.sticklab.dto.TrainingSessionRequest;
import com.sticklab.dto.TrainingSessionResponse;
import com.sticklab.dto.TrainingSessionSummaryResponse;
import com.sticklab.service.TrainingSessionService;

import jakarta.validation.Valid;

/** Sesiones de entrenamiento del usuario logueado. */
@RestController
@RequestMapping("/api/training-sessions")
public class TrainingSessionController {

    private final TrainingSessionService sessionService;

    public TrainingSessionController(TrainingSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @GetMapping
    public List<TrainingSessionSummaryResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return sessionService.list(userId(jwt));
    }

    @GetMapping("/{id}")
    public TrainingSessionResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return sessionService.get(userId(jwt), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TrainingSessionResponse create(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody TrainingSessionRequest request) {
        return sessionService.create(userId(jwt), request);
    }

    /** Reemplaza datos y lista completa de ejercicios (agregar, quitar y reordenar se hacen con este PUT). */
    @PutMapping("/{id}")
    public TrainingSessionResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @Valid @RequestBody TrainingSessionRequest request) {
        return sessionService.update(userId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        sessionService.delete(userId(jwt), id);
    }

    private static UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
