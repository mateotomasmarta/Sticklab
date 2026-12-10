package com.sticklab.dto;

import java.util.UUID;

/**
 * Datos públicos de un usuario (nunca incluye la contraseña).
 * `termsAccepted`: si aceptó la versión vigente de los términos y la política de privacidad.
 */
public record UserResponse(UUID id, String name, String email, boolean termsAccepted) {
}
