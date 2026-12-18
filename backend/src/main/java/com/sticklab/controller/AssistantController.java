package com.sticklab.controller;

import java.util.UUID;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sticklab.dto.AssistantRequest;
import com.sticklab.dto.AssistantResponse;
import com.sticklab.dto.AssistantStatusResponse;
import com.sticklab.service.AssistantService;

import jakarta.validation.Valid;

/** Asistente de IA del editor. */
@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantService assistantService;

    public AssistantController(AssistantService assistantService) {
        this.assistantService = assistantService;
    }

    /** Si está disponible y cuántos pedidos quedan hoy. */
    @GetMapping
    public AssistantStatusResponse status(@AuthenticationPrincipal Jwt jwt) {
        return assistantService.status(userId(jwt));
    }

    @PostMapping
    public AssistantResponse ask(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AssistantRequest request) {
        return assistantService.ask(userId(jwt), request);
    }

    private static UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
