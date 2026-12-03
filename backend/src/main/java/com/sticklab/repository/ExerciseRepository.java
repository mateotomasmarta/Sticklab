package com.sticklab.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.sticklab.model.Exercise;

public interface ExerciseRepository extends JpaRepository<Exercise, UUID>, JpaSpecificationExecutor<Exercise> {

    /** Busca un ejercicio solo si pertenece al usuario indicado. */
    Optional<Exercise> findByIdAndOwnerId(UUID id, UUID ownerId);

    boolean existsByOwnerIdAndTitle(UUID ownerId, String title);
}
