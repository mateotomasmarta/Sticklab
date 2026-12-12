package com.sticklab.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Ingreso con Google ({@code sticklab.google.*}).
 *
 * @param clientId id de cliente OAuth de Google Cloud; vacío si no está configurado.
 */
@ConfigurationProperties("sticklab.google")
public record GoogleProperties(String clientId) {

    public boolean enabled() {
        return clientId != null && !clientId.isBlank();
    }
}
