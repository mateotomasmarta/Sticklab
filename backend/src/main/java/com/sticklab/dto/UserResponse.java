package com.sticklab.dto;

import java.util.UUID;

/**
 * Datos públicos de un usuario (nunca incluye la contraseña).
 * `termsAccepted`: si aceptó la versión vigente de los términos y la política de privacidad.
 * `hasPassword`: si puede ingresar con contraseña (una cuenta creada con Google no tiene hasta que la crea).
 * `google`: si tiene una cuenta de Google vinculada.
 */
public record UserResponse(UUID id, String name, String email, boolean termsAccepted, boolean hasPassword,
        boolean google) {
}
