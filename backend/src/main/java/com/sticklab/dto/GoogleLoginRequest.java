package com.sticklab.dto;

import jakarta.validation.constraints.NotBlank;

/** Credencial que devuelve el botón de Google (un token de identidad firmado por Google). */
public record GoogleLoginRequest(
        @NotBlank(message = "Falta la credencial de Google.")
        String credential) {
}
