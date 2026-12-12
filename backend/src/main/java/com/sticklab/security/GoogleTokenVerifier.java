package com.sticklab.security;

import java.util.Set;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

import com.sticklab.exception.BusinessException;
import com.sticklab.exception.UnauthorizedException;

/**
 * Verifica la credencial del botón de Google: firma con las claves públicas de Google, emisor,
 * que sea para nuestra app (audiencia = nuestro id de cliente) y que no esté vencida.
 */
@Component
@EnableConfigurationProperties(GoogleProperties.class)
public class GoogleTokenVerifier {

    private static final String GOOGLE_KEYS = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> GOOGLE_ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");

    private final GoogleProperties properties;
    private JwtDecoder decoder;

    public GoogleTokenVerifier(GoogleProperties properties) {
        this.properties = properties;
    }

    /** Datos de la cuenta de Google. `id` es el "sub", que no cambia aunque cambie el email. */
    public record GoogleIdentity(String id, String email, boolean emailVerified, String name) {
    }

    public GoogleIdentity verify(String credential) {
        if (!properties.enabled()) {
            throw new GoogleUnavailableException();
        }
        Jwt jwt;
        try {
            jwt = decoder().decode(credential);
        } catch (JwtException e) {
            throw new UnauthorizedException("No pudimos verificar tu cuenta de Google. Probá de nuevo.");
        }
        return new GoogleIdentity(jwt.getSubject(), jwt.getClaimAsString("email"),
                Boolean.TRUE.equals(jwt.getClaimAsBoolean("email_verified")), jwt.getClaimAsString("name"));
    }

    /** Se arma la primera vez que se usa; las claves de Google se bajan y se guardan en memoria. */
    private synchronized JwtDecoder decoder() {
        if (decoder == null) {
            NimbusJwtDecoder nimbus = NimbusJwtDecoder.withJwkSetUri(GOOGLE_KEYS).build();
            OAuth2TokenValidator<Jwt> issuer = jwt -> GOOGLE_ISSUERS.contains(jwt.getClaimAsString("iss"))
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Emisor inválido", null));
            OAuth2TokenValidator<Jwt> audience = jwt -> jwt.getAudience() != null
                    && jwt.getAudience().contains(properties.clientId())
                            ? OAuth2TokenValidatorResult.success()
                            : OAuth2TokenValidatorResult.failure(
                                    new OAuth2Error("invalid_token", "Audiencia inválida", null));
            nimbus.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefault(), issuer, audience));
            decoder = nimbus;
        }
        return decoder;
    }

    /** El backend no tiene configurado el id de cliente de Google. */
    static class GoogleUnavailableException extends BusinessException {
        GoogleUnavailableException() {
            super(HttpStatus.SERVICE_UNAVAILABLE, "Google no disponible",
                    "Ingresar con Google no está disponible en este momento.");
        }
    }
}
