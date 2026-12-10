package com.sticklab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Cambio del nombre del usuario logueado. */
public record UpdateProfileRequest(
        @NotBlank(message = "Ingresá tu nombre.")
        @Size(max = 100, message = "El nombre puede tener hasta 100 caracteres.")
        String name) {

    public UpdateProfileRequest {
        name = name != null ? name.trim() : null;
    }
}
