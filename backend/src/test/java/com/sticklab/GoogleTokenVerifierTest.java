package com.sticklab;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

import com.sticklab.exception.BusinessException;
import com.sticklab.exception.UnauthorizedException;
import com.sticklab.security.GoogleProperties;
import com.sticklab.security.GoogleTokenVerifier;

/** El verificador real, sin red: lo que se rechaza antes de pedir las claves a Google. */
class GoogleTokenVerifierTest {

    @Test
    void withoutClientIdIsUnavailable() {
        GoogleTokenVerifier verifier = new GoogleTokenVerifier(new GoogleProperties(""));
        assertThatThrownBy(() -> verifier.verify("x"))
                .isInstanceOf(BusinessException.class)
                .hasMessage("Ingresar con Google no está disponible en este momento.");
    }

    @Test
    void malformedCredentialIsRejected() {
        GoogleTokenVerifier verifier = new GoogleTokenVerifier(new GoogleProperties("cliente.apps.googleusercontent.com"));
        assertThatThrownBy(() -> verifier.verify("no-es-un-token"))
                .isInstanceOf(UnauthorizedException.class);
    }
}
