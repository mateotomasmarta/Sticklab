package com.sticklab.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

import com.jayway.jsonpath.JsonPath;

class TrainingSessionApiTest extends ApiTest {

    private String createSession(String token, String json) throws Exception {
        String response = mvc.perform(as(token, post("/api/training-sessions"), json))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    @Test
    void exercisesKeepOrderRepeatsAndTotal() throws Exception {
        String token = registerUser();
        String warmUp = createExercise(token, "Entrada en calor", "ROLLER", 10);
        String rondo = createExercise(token, "Rondo", "ROLLER", null);
        String shots = createExercise(token, "Tiros", "FIELD", 15);

        String id = createSession(token, """
                {"title": "Martes", "date": "2026-12-15", "sport": "ROLLER",
                 "exerciseIds": ["%s", "%s", "%s", "%s"]}
                """.formatted(shots, warmUp, rondo, warmUp));

        mvc.perform(as(token, get("/api/training-sessions/" + id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exercises", hasSize(4)))
                .andExpect(jsonPath("$.exercises[0].title").value("Tiros"))
                .andExpect(jsonPath("$.exercises[3].title").value("Entrada en calor"))
                // Suma solo las duraciones cargadas: 15 + 10 + 10.
                .andExpect(jsonPath("$.totalMinutes").value(35));

        mvc.perform(as(token, get("/api/training-sessions")))
                .andExpect(jsonPath("$[0].exerciseCount").value(4))
                .andExpect(jsonPath("$[0].totalMinutes").value(35));

        // Reordenar y quitar es mandar la lista completa.
        mvc.perform(as(token, put("/api/training-sessions/" + id), """
                {"title": "Martes", "exerciseIds": ["%s", "%s"]}
                """.formatted(rondo, shots)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exercises[0].title").value("Rondo"))
                .andExpect(jsonPath("$.date").doesNotExist())
                .andExpect(jsonPath("$.totalMinutes").value(15));
    }

    @Test
    void deletingExerciseRemovesItFromSessions() throws Exception {
        String token = registerUser();
        String kept = createExercise(token, "Queda", "FIELD", 5);
        String deleted = createExercise(token, "Se borra", "FIELD", 5);
        String id = createSession(token, """
                {"title": "Jueves", "exerciseIds": ["%s", "%s", "%s"]}
                """.formatted(deleted, kept, deleted));

        mvc.perform(as(token, delete("/api/exercises/" + deleted))).andExpect(status().isNoContent());

        mvc.perform(as(token, get("/api/training-sessions/" + id)))
                .andExpect(jsonPath("$.exercises", hasSize(1)))
                .andExpect(jsonPath("$.exercises[0].title").value("Queda"));
    }

    @Test
    void onlyOwnExercisesAndSessions() throws Exception {
        String owner = registerUser();
        String other = registerUser();
        String exercise = createExercise(owner, "Ajeno", "FIELD", 5);
        String session = createSession(owner, """
                {"title": "Privada"}
                """);

        mvc.perform(as(other, post("/api/training-sessions"), """
                {"title": "Con ejercicio ajeno", "exerciseIds": ["%s"]}
                """.formatted(exercise))).andExpect(status().isNotFound());
        mvc.perform(as(other, get("/api/training-sessions/" + session))).andExpect(status().isNotFound());
        mvc.perform(as(other, delete("/api/training-sessions/" + session))).andExpect(status().isNotFound());

        mvc.perform(as(owner, delete("/api/training-sessions/" + session))).andExpect(status().isNoContent());
        mvc.perform(as(owner, get("/api/training-sessions/" + session))).andExpect(status().isNotFound());
    }

    @Test
    void titleIsRequired() throws Exception {
        String token = registerUser();
        mvc.perform(as(token, post("/api/training-sessions"), """
                {"title": "  "}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").value("Ingresá un título."));
    }
}
