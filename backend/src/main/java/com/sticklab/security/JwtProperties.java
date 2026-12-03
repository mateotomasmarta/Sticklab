package com.sticklab.security;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuración del JWT ({@code sticklab.jwt.*}).
 *
 * @param secret     clave HS256; mínimo 32 caracteres. En producción viene de la variable JWT_SECRET.
 * @param expiration cuánto dura un token desde que se emite.
 */
@ConfigurationProperties("sticklab.jwt")
public record JwtProperties(String secret, Duration expiration) {

    public JwtProperties {
        if (secret == null || secret.length() < 32) {
            throw new IllegalStateException("sticklab.jwt.secret tiene que tener al menos 32 caracteres");
        }
        if (expiration == null) {
            expiration = Duration.ofDays(7);
        }
    }
}
