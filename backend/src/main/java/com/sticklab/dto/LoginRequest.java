package com.sticklab.dto;

import jakarta.validation.constraints.NotBlank;

/** Credenciales para ingresar. */
public record LoginRequest(
        @NotBlank(message = "Ingresá tu email.")
        String email,

        @NotBlank(message = "Ingresá tu contraseña.")
        String password) {

    /** Recorta espacios del email antes de validar. */
    public LoginRequest {
        email = email != null ? email.trim() : null;
    }
}
