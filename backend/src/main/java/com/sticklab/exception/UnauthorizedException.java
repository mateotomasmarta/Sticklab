package com.sticklab.exception;

import org.springframework.http.HttpStatus;

/** Credenciales inválidas o sesión no válida. HTTP 401. */
public class UnauthorizedException extends BusinessException {

    public UnauthorizedException(String detail) {
        super(HttpStatus.UNAUTHORIZED, "No autorizado", detail);
    }
}
