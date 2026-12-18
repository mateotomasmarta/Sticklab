package com.sticklab.api;

import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import com.sticklab.service.ChatModelClient.AssistantUnavailableException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

class AssistantApiTest extends ApiTest {

    private static final String ASK = """
            {"message": "Armá un 2 contra 1", "sport": "ROLLER",
             "exercise": {"sheet": {"title": ""}, "animation": {}},
             "history": [{"role": "user", "text": "Hola"}, {"role": "assistant", "text": "¿Qué armamos?"}]}
            """;

    @Autowired
    private ObjectMapper objectMapper;

    private JsonNode json(String text) {
        return objectMapper.readTree(text);
    }

    @Test
    void buildsAndCountsRequests() throws Exception {
        String token = registerUser();
        when(chatModel.completeJson(anyList())).thenReturn(json("""
                {"reply": "Armé un 2 contra 1.",
                 "exercise": {"sheet": {"title": "2 contra 1"}, "animation": {"steps": [{}]}}}
                """));

        mvc.perform(as(token, get("/api/assistant")))
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.remaining").value(20));

        mvc.perform(as(token, post("/api/assistant"), ASK))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value("Armé un 2 contra 1."))
                .andExpect(jsonPath("$.exercise.sheet.title").value("2 contra 1"))
                .andExpect(jsonPath("$.remaining").value(19));
    }

    @Test
    void bringsSavedExercise() throws Exception {
        String token = registerUser();
        String id = createExercise(token, "Salida por banda", "FIELD", 10);
        when(chatModel.completeJson(anyList()))
                .thenReturn(json("{\"reply\": \"Lo busco.\", \"exercise\": null, \"lookup\": \"" + id + "\"}"))
                .thenReturn(json("{\"reply\": \"Te traje Salida por banda.\", \"useReference\": true}"));

        mvc.perform(as(token, post("/api/assistant"), ASK))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value("Te traje Salida por banda."))
                .andExpect(jsonPath("$.exercise.sheet.title").value("Salida por banda"))
                .andExpect(jsonPath("$.exercise.sheet.sport").value("FIELD"))
                .andExpect(jsonPath("$.exercise.animation").exists());
    }

    @Test
    void failedRequestDoesNotCount() throws Exception {
        String token = registerUser();
        when(chatModel.completeJson(anyList())).thenThrow(new AssistantUnavailableException());

        mvc.perform(as(token, post("/api/assistant"), ASK))
                .andExpect(status().isServiceUnavailable());
        mvc.perform(as(token, get("/api/assistant")))
                .andExpect(jsonPath("$.remaining").value(20));
    }

    @Test
    void dailyLimit() throws Exception {
        String token = registerUser();
        when(chatModel.completeJson(anyList())).thenReturn(json("{\"reply\": \"Hola\", \"exercise\": null}"));

        for (int i = 0; i < 20; i++) {
            mvc.perform(as(token, post("/api/assistant"), ASK)).andExpect(status().isOk());
        }
        mvc.perform(as(token, post("/api/assistant"), ASK))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.detail").value("Ya usaste los 20 pedidos de hoy al asistente. Mañana podés seguir."));
    }

    @Test
    void messageIsRequired() throws Exception {
        String token = registerUser();
        mvc.perform(as(token, post("/api/assistant"), "{\"message\": \" \", \"sport\": \"FIELD\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.message").value("Escribí qué querés armar."));
    }
}
