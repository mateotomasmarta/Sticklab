package com.sticklab.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Cambio de contraseña: pide la actual. */
public record ChangePasswordRequest(
        @NotBlank(message = "Ingresá tu contraseña actual.")
        String currentPassword,

        @NotBlank(message = "Ingresá una contraseña.")
        @Size(min = 8, max = 72, message = "La contraseña tiene que tener entre 8 y 72 caracteres.")
        String newPassword) {
}
