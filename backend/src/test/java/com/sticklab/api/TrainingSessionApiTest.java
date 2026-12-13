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

    @Test
    void textBlocksAndNotesKeepOrder() throws Exception {
        String token = registerUser();
        String rondo = createExercise(token, "Rondo", "ROLLER", 10);

        String id = createSession(token, """
                {"title": "Viernes", "items": [
                  {"text": "  Entrada en calor: trote y movilidad  "},
                  {"exerciseId": "%s", "note": "Con dos toques"},
                  {"text": "Charla final"},
                  {"exerciseId": "%s", "note": "   "}
                ]}
                """.formatted(rondo, rondo));

        mvc.perform(as(token, get("/api/training-sessions/" + id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(4)))
                .andExpect(jsonPath("$.items[0].type").value("TEXT"))
                .andExpect(jsonPath("$.items[0].text").value("Entrada en calor: trote y movilidad"))
                .andExpect(jsonPath("$.items[1].type").value("EXERCISE"))
                .andExpect(jsonPath("$.items[1].exercise.title").value("Rondo"))
                .andExpect(jsonPath("$.items[1].note").value("Con dos toques"))
                .andExpect(jsonPath("$.items[3].note").doesNotExist())
                .andExpect(jsonPath("$.exercises", hasSize(2)))
                .andExpect(jsonPath("$.totalMinutes").value(20));

        mvc.perform(as(token, get("/api/training-sessions")))
                .andExpect(jsonPath("$[0].exerciseCount").value(2));
    }

    @Test
    void itemMustBeExerciseOrText() throws Exception {
        String token = registerUser();
        String rondo = createExercise(token, "Rondo", "ROLLER", null);
        for (String item : new String[] {
                "{\"exerciseId\": \"%s\", \"text\": \"Las dos cosas\"}".formatted(rondo),
                "{\"note\": \"Sin ejercicio\"}",
                "{\"text\": \"Texto\", \"note\": \"Con nota\"}" }) {
            mvc.perform(as(token, post("/api/training-sessions"), """
                    {"title": "Mal", "items": [%s]}
                    """.formatted(item)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.items")
                            .value("Cada elemento de la sesión tiene que ser un ejercicio o un texto."));
        }
    }

    @Test
    void searchAndFilters() throws Exception {
        String token = registerUser();
        createSession(token, """
                {"title": "Martes técnico", "sport": "ROLLER", "category": "U16"}
                """);
        createSession(token, """
                {"title": "Jueves táctico", "sport": "FIELD", "category": "U16"}
                """);
        createSession(token, """
                {"title": "Sábado", "sport": "ROLLER", "category": "FIRST_TEAM"}
                """);

        mvc.perform(as(token, get("/api/training-sessions").param("q", "TECNICO")))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Martes técnico"));
        mvc.perform(as(token, get("/api/training-sessions").param("sport", "ROLLER")))
                .andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(as(token, get("/api/training-sessions").param("sport", "ROLLER").param("category", "U16")))
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void duplicateCopiesEverything() throws Exception {
        String token = registerUser();
        String rondo = createExercise(token, "Rondo", "ROLLER", 10);
        String id = createSession(token, """
                {"title": "Martes", "date": "2026-12-15", "sport": "ROLLER", "items": [
                  {"text": "Entrada en calor"},
                  {"exerciseId": "%s", "note": "Con dos toques"}
                ]}
                """.formatted(rondo));

        mvc.perform(as(token, post("/api/training-sessions/" + id + "/duplicate")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(org.hamcrest.Matchers.not(id)))
                .andExpect(jsonPath("$.title").value("Martes (copia)"))
                .andExpect(jsonPath("$.date").value("2026-12-15"))
                .andExpect(jsonPath("$.items[0].text").value("Entrada en calor"))
                .andExpect(jsonPath("$.items[1].note").value("Con dos toques"));
        mvc.perform(as(token, post("/api/training-sessions/" + id + "/duplicate")))
                .andExpect(jsonPath("$.title").value("Martes (copia 2)"));
    }
}
