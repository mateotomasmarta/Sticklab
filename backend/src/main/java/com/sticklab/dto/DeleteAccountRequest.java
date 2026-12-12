package com.sticklab.dto;


/** Baja de la cuenta: pide la contraseña. */
public record DeleteAccountRequest(
        /** Confirma con la contraseña si la cuenta tiene; si es solo con Google, escribiendo su email. */
        String password,
        String email) {
}
