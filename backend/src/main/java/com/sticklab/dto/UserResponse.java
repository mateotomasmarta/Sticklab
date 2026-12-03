package com.sticklab.dto;

import java.util.UUID;

/** Datos públicos de un usuario (nunca incluye la contraseña). */
public record UserResponse(UUID id, String name, String email) {
}
