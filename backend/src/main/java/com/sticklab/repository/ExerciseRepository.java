package com.sticklab.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.sticklab.model.Exercise;

public interface ExerciseRepository extends JpaRepository<Exercise, UUID>, JpaSpecificationExecutor<Exercise> {

    /** Busca un ejercicio solo si pertenece al usuario indicado. */
    Optional<Exercise> findByIdAndOwnerId(UUID id, UUID ownerId);

    boolean existsByOwnerIdAndTitle(UUID ownerId, String title);

    /** Ejercicios del usuario entre los ids indicados (los ajenos o inexistentes no aparecen). */
    List<Exercise> findByOwnerIdAndIdIn(UUID ownerId, Collection<UUID> ids);

    /** Borra todos los ejercicios del usuario (la base los quita de las sesiones). */
    @Modifying
    @Query("delete from Exercise e where e.owner.id = :ownerId")
    int deleteAllByOwner(UUID ownerId);
}
