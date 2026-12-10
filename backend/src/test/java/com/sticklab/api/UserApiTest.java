package com.sticklab.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;

import com.jayway.jsonpath.JsonPath;

class UserApiTest extends ApiTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void changeNameEmailAndPassword() throws Exception {
        String token = registerUser();
        mvc.perform(as(token, put("/api/users/me"), """
                {"name": "  Nuevo Nombre  "}
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Nuevo Nombre"));

        String email = "cambiado-" + UUID.randomUUID() + "@sticklab.test";
        mvc.perform(as(token, put("/api/users/me/email"), """
                {"email": "%s", "currentPassword": "mala-clave"}
                """.formatted(email)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.currentPassword").value("La contraseña no es correcta."));
        mvc.perform(as(token, put("/api/users/me/email"), """
                {"email": "%s", "currentPassword": "clave-de-prueba"}
                """.formatted(email.toUpperCase())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        mvc.perform(as(token, put("/api/users/me/password"), """
                {"currentPassword": "clave-de-prueba", "newPassword": "otra-clave-nueva"}
                """))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "otra-clave-nueva"}
                """.formatted(email)))
                .andExpect(status().isOk());
    }

    @Test
    void existingAccountsAcceptTermsLater() throws Exception {
        String token = registerUser();
        String id = JsonPath.read(mvc.perform(as(token, get("/api/users/me")))
                .andReturn().getResponse().getContentAsString(), "$.id");
        // Como una cuenta de antes de los términos.
        jdbc.update("update users set terms_version = null, terms_accepted_at = null where id = ?", UUID.fromString(id));
        mvc.perform(as(token, get("/api/users/me")))
                .andExpect(jsonPath("$.termsAccepted").value(false));
        mvc.perform(as(token, post("/api/users/me/terms")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.termsAccepted").value(true));
    }

    @Test
    void deleteAccountRemovesEverything() throws Exception {
        String token = registerUser();
        String exerciseId = createExercise(token, "Rondo", "ROLLER", 10);
        mvc.perform(as(token, post("/api/training-sessions"), """
                {"title": "Martes", "exerciseIds": ["%s"]}
                """.formatted(exerciseId)))
                .andExpect(status().isCreated());

        mvc.perform(as(token, delete("/api/users/me"), """
                {"password": "mala-clave"}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").value("La contraseña no es correcta."));
        mvc.perform(as(token, delete("/api/users/me"), """
                {"password": "clave-de-prueba"}
                """))
                .andExpect(status().isNoContent());

        // El token ya no sirve y no queda nada suyo.
        mvc.perform(as(token, get("/api/users/me"))).andExpect(status().isUnauthorized());
        Integer exercises = jdbc.queryForObject("select count(*) from exercises where id = ?", Integer.class,
                UUID.fromString(exerciseId));
        org.junit.jupiter.api.Assertions.assertEquals(0, exercises);
    }
}
