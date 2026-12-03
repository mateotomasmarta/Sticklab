package com.sticklab.exception;

import org.springframework.http.HttpStatus;

/**
 * Base de las excepciones de negocio que lanzan los services.
 * El {@link GlobalExceptionHandler} las traduce a una respuesta ProblemDetail con su estado HTTP.
 * Los mensajes están en español porque el frontend los muestra tal cual.
 */
public abstract class BusinessException extends RuntimeException {

    private final HttpStatus status;
    private final String title;

    protected BusinessException(HttpStatus status, String title, String detail) {
        super(detail);
        this.status = status;
        this.title = title;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getTitle() {
        return title;
    }
}
