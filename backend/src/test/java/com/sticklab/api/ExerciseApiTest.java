package com.sticklab.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

class ExerciseApiTest extends ApiTest {

    @Test
    void createReadUpdateAndDelete() throws Exception {
        String token = registerUser();
        String id = createExercise(token, "Salida por banda", "ROLLER", 15);

        mvc.perform(as(token, get("/api/exercises/" + id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Salida por banda"))
                .andExpect(jsonPath("$.animation.version").value(1));

        String update = """
                {"title": "Salida por banda corta", "sport": "FIELD", "objective": "PASSING",
                 "description": "  Con dos toques  ", "animation": {"version": 1, "steps": []}}
                """;
        mvc.perform(as(token, put("/api/exercises/" + id), update))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sport").value("FIELD"))
                .andExpect(jsonPath("$.description").value("Con dos toques"))
                .andExpect(jsonPath("$.durationMinutes").doesNotExist())
                .andExpect(jsonPath("$.animation.steps", hasSize(0)));

        mvc.perform(as(token, delete("/api/exercises/" + id))).andExpect(status().isNoContent());
        mvc.perform(as(token, get("/api/exercises/" + id))).andExpect(status().isNotFound());
    }

    @Test
    void missingAnimationIsEmptyObject() throws Exception {
        String token = registerUser();
        mvc.perform(as(token, post("/api/exercises"), """
                {"title": "Sin animación", "sport": "FIELD"}
                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.animation").isMap());
    }

    @Test
    void invalidExerciseReturnsFieldErrors() throws Exception {
        String token = registerUser();
        mvc.perform(as(token, post("/api/exercises"), """
                {"title": " ", "durationMinutes": 500, "thumbnail": "data:image/jpeg;base64,AAAA"}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").value("Ingresá un título."))
                .andExpect(jsonPath("$.errors.sport").value("Elegí el deporte."))
                .andExpect(jsonPath("$.errors.durationMinutes").value("La duración puede ser de hasta 240 minutos."))
                .andExpect(jsonPath("$.errors.thumbnail").value("La miniatura tiene que ser una imagen PNG."));
    }

    @Test
    void searchIgnoresCaseAndAccentsAndFilters() throws Exception {
        String token = registerUser();
        createExercise(token, "Definición en el área", "ROLLER", 10);
        createExercise(token, "Rondo 4 contra 2", "ROLLER", 10);
        createExercise(token, "Definicion con arquero", "FIELD", 10);

        mvc.perform(as(token, get("/api/exercises").param("q", "DEFINICIÓN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                // Los últimos modificados primero, y el listado no trae la animación.
                .andExpect(jsonPath("$[0].title").value("Definicion con arquero"))
                .andExpect(jsonPath("$[0].animation").doesNotExist());

        mvc.perform(as(token, get("/api/exercises").param("q", "definicion").param("sport", "ROLLER")))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Definición en el área"));
    }

    @Test
    void duplicateAddsCopyToTitle() throws Exception {
        String token = registerUser();
        String id = createExercise(token, "Córner corto", "FIELD", 20);

        mvc.perform(as(token, post("/api/exercises/" + id + "/duplicate")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Córner corto (copia)"))
                .andExpect(jsonPath("$.durationMinutes").value(20));
        mvc.perform(as(token, post("/api/exercises/" + id + "/duplicate")))
                .andExpect(jsonPath("$.title").value("Córner corto (copia 2)"));
    }

    @Test
    void otherUsersExerciseIsNotFound() throws Exception {
        String owner = registerUser();
        String other = registerUser();
        String id = createExercise(owner, "Privado", "FIELD", null);

        mvc.perform(as(other, get("/api/exercises/" + id))).andExpect(status().isNotFound());
        mvc.perform(as(other, put("/api/exercises/" + id), """
                {"title": "Robado", "sport": "FIELD"}
                """)).andExpect(status().isNotFound());
        mvc.perform(as(other, delete("/api/exercises/" + id))).andExpect(status().isNotFound());
        mvc.perform(as(other, get("/api/exercises"))).andExpect(jsonPath("$", hasSize(0)));
    }
}
