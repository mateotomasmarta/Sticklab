package com.sticklab.exception;

import org.springframework.http.HttpStatus;

/** El recurso choca con uno existente (por ejemplo, un email ya registrado). HTTP 409. */
public class ConflictException extends BusinessException {

    public ConflictException(String detail) {
        super(HttpStatus.CONFLICT, "Conflicto", detail);
    }
}
