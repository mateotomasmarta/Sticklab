package com.sticklab.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Cambio de email: pide la contraseña actual. */
public record ChangeEmailRequest(
        @NotBlank(message = "Ingresá tu email.")
        @Email(message = "El email no es válido.")
        @Size(max = 254, message = "El email es demasiado largo.")
        String email,

        @NotBlank(message = "Ingresá tu contraseña actual.")
        String currentPassword) {

    public ChangeEmailRequest {
        email = email != null ? email.trim() : null;
    }
}
