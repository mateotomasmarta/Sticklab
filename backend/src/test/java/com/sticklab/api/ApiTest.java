package com.sticklab.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;
import com.sticklab.TestcontainersConfiguration;
import com.sticklab.security.GoogleTokenVerifier;
import com.sticklab.service.ChatModelClient;

/**
 * Base de los tests de la API: la app entera con su seguridad, sobre PostgreSQL en un contenedor.
 * Todos comparten la base, así que cada test crea sus propios usuarios con emails únicos.
 */
// Con una clave cualquiera el asistente está disponible; la IA es de mentira (chatModel).
@SpringBootTest(properties = "sticklab.assistant.api-key=clave-de-prueba")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
abstract class ApiTest {

    @Autowired
    protected MockMvc mvc;

    /** Google de mentira: cada test dice qué cuenta devuelve (va acá para que todos compartan la app). */
    @MockitoBean
    protected GoogleTokenVerifier googleTokenVerifier;

    /** IA de mentira: cada test dice qué responde. */
    @MockitoBean
    protected ChatModelClient chatModel;

    /** Crea una cuenta nueva y devuelve su token. */
    protected String registerUser() throws Exception {
        String email = "entrenador-" + UUID.randomUUID() + "@sticklab.test";
        String body = """
                {"name": "Entrenador", "email": "%s", "password": "clave-de-prueba", "acceptTerms": true}
                """.formatted(email);
        String response = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.token");
    }

    /** Agrega el token y el cuerpo JSON a un pedido. */
    protected static MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder request, String json) {
        request.header("Authorization", "Bearer " + token);
        if (json != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(json);
        }
        return request;
    }

    protected static MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder request) {
        return as(token, request, null);
    }

    /** Crea un ejercicio y devuelve su id. */
    protected String createExercise(String token, String title, String sport, Integer minutes) throws Exception {
        String body = """
                {"title": "%s", "sport": "%s", "durationMinutes": %s, "animation": {"version": 1}}
                """.formatted(title, sport, minutes);
        String response = mvc.perform(as(token, post("/api/exercises"), body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.id");
    }
}
