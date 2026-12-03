package com.sticklab.dto;

import com.sticklab.model.Category;
import com.sticklab.model.Exercise;
import com.sticklab.model.Objective;
import com.sticklab.model.Sport;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

/**
 * Datos para crear o reemplazar un ejercicio (ficha + animación).
 * Solo título y deporte son obligatorios. Si no se manda animación, queda vacía ({}).
 */
public record ExerciseRequest(
        @NotBlank(message = "Ingresá un título.")
        @Size(max = Exercise.TITLE_MAX_LENGTH, message = "El título puede tener hasta 150 caracteres.")
        String title,

        @NotNull(message = "Elegí el deporte.")
        Sport sport,

        Objective objective,

        Category category,

        @Min(value = 1, message = "La duración tiene que ser de al menos 1 minuto.")
        @Max(value = 240, message = "La duración puede ser de hasta 240 minutos.")
        Integer durationMinutes,

        @Size(max = Exercise.DESCRIPTION_MAX_LENGTH, message = "La descripción puede tener hasta 2000 caracteres.")
        String description,

        JsonNode animation,

        @Size(max = Exercise.THUMBNAIL_MAX_LENGTH, message = "La miniatura es demasiado grande.")
        @Pattern(regexp = "^data:image/png;base64,[A-Za-z0-9+/=]+$",
                message = "La miniatura tiene que ser una imagen PNG.")
        String thumbnail) {

    /** La animación, si viene, tiene que ser un objeto JSON. */
    @AssertTrue(message = "La animación tiene que ser un objeto JSON.")
    public boolean isAnimationValid() {
        return animation == null || animation.isNull() || animation.isObject();
    }

    /** La animación, como texto JSON, no puede pasar de {@link Exercise#ANIMATION_MAX_LENGTH} caracteres. */
    @AssertTrue(message = "La animación es demasiado grande.")
    public boolean isAnimationSizeValid() {
        return animation == null || animation.toString().length() <= Exercise.ANIMATION_MAX_LENGTH;
    }

    /** Recorta espacios del título y de la descripción; una descripción vacía queda como null. */
    public ExerciseRequest {
        title = title != null ? title.trim() : null;
        description = description != null && !description.isBlank() ? description.trim() : null;
    }
}
