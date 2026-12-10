package com.sticklab.api;

import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class AuthApiTest extends ApiTest {

    @Test
    void registerLoginAndMe() throws Exception {
        String register = """
                {"name": "  Ana  ", "email": " Ana.Auth@StickLab.test ", "password": "clave-de-prueba", "acceptTerms": true}
                """;
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(register))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.user.name").value("Ana"))
                .andExpect(jsonPath("$.user.email").value("ana.auth@sticklab.test"))
                .andExpect(jsonPath("$.user.termsAccepted").value(true));

        // El email no distingue mayúsculas al ingresar.
        String login = """
                {"email": "ANA.AUTH@sticklab.test", "password": "clave-de-prueba"}
                """;
        String response = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String token = com.jayway.jsonpath.JsonPath.read(response, "$.token");

        mvc.perform(as(token, get("/api/users/me")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ana.auth@sticklab.test"));
    }

    @Test
    void repeatedEmailIsConflict() throws Exception {
        String body = """
                {"name": "Beto", "email": "beto.auth@sticklab.test", "password": "clave-de-prueba", "acceptTerms": true}
                """;
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Ya existe una cuenta con ese email."));
    }

    @Test
    void wrongPasswordIsUnauthorized() throws Exception {
        String register = """
                {"name": "Caro", "email": "caro.auth@sticklab.test", "password": "clave-de-prueba", "acceptTerms": true}
                """;
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(register))
                .andExpect(status().isCreated());
        String login = """
                {"email": "caro.auth@sticklab.test", "password": "otra-clave"}
                """;
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void invalidRegisterReturnsFieldErrors() throws Exception {
        String body = """
                {"name": "", "email": "no-es-email", "password": "corta", "acceptTerms": false}
                """;
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").value("Ingresá tu nombre."))
                .andExpect(jsonPath("$.errors.email").value("El email no es válido."))
                .andExpect(jsonPath("$.errors.password").value("La contraseña tiene que tener entre 8 y 72 caracteres."))
                .andExpect(jsonPath("$.errors.acceptTerms")
                        .value("Para crear la cuenta tenés que aceptar los términos y la política de privacidad."));
    }

    @Test
    void apiNeedsToken() throws Exception {
        mvc.perform(get("/api/exercises")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/users/me").header("Authorization", "Bearer token-inventado"))
                .andExpect(status().isUnauthorized());
    }
}
