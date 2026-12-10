package com.sticklab.exception;

import java.util.Map;

import org.springframework.http.HttpStatus;

/**
 * Un dato que pasó la validación de formato pero no es correcto (por ejemplo, la contraseña actual).
 * HTTP 400 con "errors" (campo → mensaje), igual que los errores de @Valid.
 */
public class InvalidFieldException extends BusinessException {

    private final Map<String, String> errors;

    public InvalidFieldException(String field, String message) {
        super(HttpStatus.BAD_REQUEST, "Datos inválidos", "Revisá los datos ingresados.");
        this.errors = Map.of(field, message);
    }

    public Map<String, String> getErrors() {
        return errors;
    }
}
