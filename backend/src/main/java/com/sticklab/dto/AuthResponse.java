package com.sticklab.dto;

import java.time.Instant;

/** Respuesta de registro y login: el JWT para el header Authorization, su vencimiento y el usuario. */
public record AuthResponse(String token, Instant expiresAt, UserResponse user) {
}
