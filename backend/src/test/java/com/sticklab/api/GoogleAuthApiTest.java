package com.sticklab.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import com.jayway.jsonpath.JsonPath;
import com.sticklab.exception.UnauthorizedException;
import com.sticklab.security.GoogleTokenVerifier.GoogleIdentity;

class GoogleAuthApiTest extends ApiTest {

    /** Ingresa con Google como la cuenta indicada y devuelve el token. */
    private String loginWithGoogle(GoogleIdentity identity) throws Exception {
        when(googleTokenVerifier.verify(anyString())).thenReturn(identity);
        String response = mvc.perform(post("/api/auth/google").contentType(MediaType.APPLICATION_JSON)
                .content("{\"credential\": \"credencial-de-google\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.token");
    }

    private static GoogleIdentity identity(String email) {
        return new GoogleIdentity(UUID.randomUUID().toString(), email, true, "Lucía Gómez");
    }

    private static String newEmail() {
        return "google-" + UUID.randomUUID() + "@sticklab.test";
    }

    @Test
    void firstTimeCreatesAccountWithoutPasswordOrTerms() throws Exception {
        String email = newEmail();
        GoogleIdentity google = identity(email.toUpperCase());
        String token = loginWithGoogle(google);

        mvc.perform(as(token, get("/api/users/me")))
                .andExpect(jsonPath("$.name").value("Lucía Gómez"))
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.google").value(true))
                .andExpect(jsonPath("$.hasPassword").value(false))
                .andExpect(jsonPath("$.termsAccepted").value(false));

        // La segunda vez entra a la misma cuenta.
        String again = loginWithGoogle(google);
        String id = JsonPath.read(mvc.perform(as(again, get("/api/users/me"))).andReturn().getResponse()
                .getContentAsString(), "$.id");
        String firstId = JsonPath.read(mvc.perform(as(token, get("/api/users/me"))).andReturn().getResponse()
                .getContentAsString(), "$.id");
        assertThat(id).isEqualTo(firstId);
    }

    @Test
    void sameEmailLinksExistingAccount() throws Exception {
        String email = newEmail();
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                {"name": "Ana", "email": "%s", "password": "clave-de-prueba", "acceptTerms": true}
                """.formatted(email))).andExpect(status().isCreated());

        String token = loginWithGoogle(identity(email));
        mvc.perform(as(token, get("/api/users/me")))
                .andExpect(jsonPath("$.name").value("Ana"))
                .andExpect(jsonPath("$.google").value(true))
                .andExpect(jsonPath("$.hasPassword").value(true))
                .andExpect(jsonPath("$.termsAccepted").value(true));

        // Sigue pudiendo entrar con su contraseña.
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "clave-de-prueba"}
                """.formatted(email))).andExpect(status().isOk());
    }

    @Test
    void unverifiedEmailIsRejected() throws Exception {
        when(googleTokenVerifier.verify(anyString()))
                .thenReturn(new GoogleIdentity(UUID.randomUUID().toString(), newEmail(), false, "X"));
        mvc.perform(post("/api/auth/google").contentType(MediaType.APPLICATION_JSON)
                .content("{\"credential\": \"x\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Tu cuenta de Google no tiene el email verificado."));
    }

    @Test
    void invalidCredentialIsUnauthorized() throws Exception {
        when(googleTokenVerifier.verify(anyString()))
                .thenThrow(new UnauthorizedException("No pudimos verificar tu cuenta de Google. Probá de nuevo."));
        mvc.perform(post("/api/auth/google").contentType(MediaType.APPLICATION_JSON)
                .content("{\"credential\": \"x\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void googleOnlyAccountCannotLoginWithPassword() throws Exception {
        String email = newEmail();
        loginWithGoogle(identity(email));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "cualquier-clave"}
                """.formatted(email)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("El email o la contraseña son incorrectos."));
    }

    @Test
    void googleOnlyAccountCreatesPasswordThenCanChangeEmail() throws Exception {
        String email = newEmail();
        String token = loginWithGoogle(identity(email));

        mvc.perform(as(token, put("/api/users/me/email"), """
                {"email": "%s", "currentPassword": "algo"}
                """.formatted(newEmail())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("Creá una contraseña antes de cambiar el email."));

        // Crea la contraseña sin pedir la actual.
        mvc.perform(as(token, put("/api/users/me/password"), """
                {"newPassword": "clave-nueva-123"}
                """)).andExpect(status().isNoContent());
        mvc.perform(as(token, get("/api/users/me"))).andExpect(jsonPath("$.hasPassword").value(true));

        // Desde ahí cambiar la contraseña pide la actual.
        mvc.perform(as(token, put("/api/users/me/password"), """
                {"newPassword": "otra-clave-456"}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.currentPassword").value("Ingresá tu contraseña actual."));
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "clave-nueva-123"}
                """.formatted(email))).andExpect(status().isOk());
    }

    @Test
    void googleOnlyAccountDeletesConfirmingEmail() throws Exception {
        String email = newEmail();
        String token = loginWithGoogle(identity(email));

        mvc.perform(as(token, delete("/api/users/me"), "{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("Escribí el email de tu cuenta."));
        mvc.perform(as(token, delete("/api/users/me"), """
                {"email": "otro@sticklab.test"}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("El email no coincide con el de tu cuenta."));
        mvc.perform(as(token, delete("/api/users/me"), """
                {"email": " %s "}
                """.formatted(email.toUpperCase()))).andExpect(status().isNoContent());
        mvc.perform(as(token, get("/api/users/me"))).andExpect(status().isUnauthorized());
    }
}
