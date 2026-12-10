package com.sticklab.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Datos para crear una cuenta. */
public record RegisterRequest(
        @NotBlank(message = "Ingresá tu nombre.")
        @Size(max = 100, message = "El nombre puede tener hasta 100 caracteres.")
        String name,

        @NotBlank(message = "Ingresá tu email.")
        @Email(message = "El email no es válido.")
        @Size(max = 254, message = "El email es demasiado largo.")
        String email,

        // BCrypt solo usa los primeros 72 bytes, por eso el máximo.
        @NotBlank(message = "Ingresá una contraseña.")
        @Size(min = 8, max = 72, message = "La contraseña tiene que tener entre 8 y 72 caracteres.")
        String password,

        // La casilla "Acepto los términos…" (arranca sin marcar): sin ella no se crea la cuenta.
        @NotNull(message = TERMS_MESSAGE)
        @AssertTrue(message = TERMS_MESSAGE)
        Boolean acceptTerms) {

    public static final String TERMS_MESSAGE = "Para crear la cuenta tenés que aceptar los términos y la política de privacidad.";

    /** Recorta espacios antes de validar (el autocompletado del celular suele agregarlos). */
    public RegisterRequest {
        name = name != null ? name.trim() : null;
        email = email != null ? email.trim() : null;
    }
}
