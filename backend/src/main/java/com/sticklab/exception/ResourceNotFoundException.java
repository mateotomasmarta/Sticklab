package com.sticklab.exception;

import org.springframework.http.HttpStatus;

/** El recurso pedido no existe o no pertenece al usuario. HTTP 404. */
public class ResourceNotFoundException extends BusinessException {

    public ResourceNotFoundException(String detail) {
        super(HttpStatus.NOT_FOUND, "No encontrado", detail);
    }
}
