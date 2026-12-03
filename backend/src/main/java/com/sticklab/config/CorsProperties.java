package com.sticklab.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Orígenes (dominios del frontend) que pueden llamar a la API.
 * Se configura en {@code sticklab.cors.allowed-origins}; en producción con la variable CORS_ALLOWED_ORIGINS.
 */
@ConfigurationProperties("sticklab.cors")
public record CorsProperties(List<String> allowedOrigins) {
}
