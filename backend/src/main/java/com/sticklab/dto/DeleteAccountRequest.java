package com.sticklab.dto;

import jakarta.validation.constraints.NotBlank;

/** Baja de la cuenta: pide la contraseña. */
public record DeleteAccountRequest(
        @NotBlank(message = "Ingresá tu contraseña.")
        String password) {
}
