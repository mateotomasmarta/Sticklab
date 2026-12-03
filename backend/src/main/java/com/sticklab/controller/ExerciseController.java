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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.sticklab.dto.ExerciseRequest;
import com.sticklab.dto.ExerciseResponse;
import com.sticklab.dto.ExerciseSummaryResponse;
import com.sticklab.model.Category;
import com.sticklab.model.Objective;
import com.sticklab.model.Sport;
import com.sticklab.service.ExerciseService;

import jakarta.validation.Valid;

/** Biblioteca de ejercicios del usuario logueado. */
@RestController
@RequestMapping("/api/exercises")
public class ExerciseController {

    private final ExerciseService exerciseService;

    public ExerciseController(ExerciseService exerciseService) {
        this.exerciseService = exerciseService;
    }

    /** Listado resumido. Filtros opcionales: q (título), sport, objective, category. */
    @GetMapping
    public List<ExerciseSummaryResponse> search(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Sport sport,
            @RequestParam(required = false) Objective objective,
            @RequestParam(required = false) Category category) {
        return exerciseService.search(userId(jwt), q, sport, objective, category);
    }

    @GetMapping("/{id}")
    public ExerciseResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return exerciseService.get(userId(jwt), id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExerciseResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ExerciseRequest request) {
        return exerciseService.create(userId(jwt), request);
    }

    @PutMapping("/{id}")
    public ExerciseResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @Valid @RequestBody ExerciseRequest request) {
        return exerciseService.update(userId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        exerciseService.delete(userId(jwt), id);
    }

    @PostMapping("/{id}/duplicate")
    @ResponseStatus(HttpStatus.CREATED)
    public ExerciseResponse duplicate(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return exerciseService.duplicate(userId(jwt), id);
    }

    private static UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
