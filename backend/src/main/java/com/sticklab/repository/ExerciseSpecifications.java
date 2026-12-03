package com.sticklab.repository;

import java.util.UUID;

import org.springframework.data.jpa.domain.Specification;

import com.sticklab.model.Category;
import com.sticklab.model.Exercise;
import com.sticklab.model.Objective;
import com.sticklab.model.Sport;

/** Filtros combinables para la biblioteca. Un valor null no restringe nada ({@link Specification#unrestricted()}). */
public final class ExerciseSpecifications {

    private ExerciseSpecifications() {
    }

    public static Specification<Exercise> ownedBy(UUID ownerId) {
        return (root, query, cb) -> cb.equal(root.get("owner").get("id"), ownerId);
    }

    /** {@code normalizedText} ya tiene que venir en minúsculas y sin tildes. */
    public static Specification<Exercise> titleContains(String normalizedText) {
        if (normalizedText == null || normalizedText.isEmpty()) {
            return Specification.unrestricted();
        }
        String pattern = "%" + escapeLike(normalizedText) + "%";
        return (root, query, cb) -> cb.like(root.get("searchTitle"), pattern, '\\');
    }

    public static Specification<Exercise> hasSport(Sport sport) {
        return sport == null ? Specification.unrestricted() : (root, query, cb) -> cb.equal(root.get("sport"), sport);
    }

    public static Specification<Exercise> hasObjective(Objective objective) {
        return objective == null ? Specification.unrestricted() : (root, query, cb) -> cb.equal(root.get("objective"), objective);
    }

    public static Specification<Exercise> hasCategory(Category category) {
        return category == null ? Specification.unrestricted() : (root, query, cb) -> cb.equal(root.get("category"), category);
    }

    /** Evita que % y _ escritos por el usuario funcionen como comodines. */
    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
