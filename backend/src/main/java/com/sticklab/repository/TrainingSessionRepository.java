package com.sticklab.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.sticklab.model.TrainingSession;

public interface TrainingSessionRepository extends JpaRepository<TrainingSession, UUID> {

    /** Sesiones del usuario: primero las de fecha más reciente, las sin fecha al final; a igual fecha, la última modificada. */
    @Query("""
            select s from TrainingSession s
            left join fetch s.items i
            left join fetch i.exercise
            where s.owner.id = :ownerId
            order by s.date desc nulls last, s.updatedAt desc
            """)
    List<TrainingSession> findAllByOwnerWithExercises(UUID ownerId);

    /** Si el usuario ya tiene una sesión con ese título (para el nombre de una copia). */
    boolean existsByOwnerIdAndTitle(UUID ownerId, String title);

    /** Busca una sesión solo si pertenece al usuario indicado. */
    Optional<TrainingSession> findByIdAndOwnerId(UUID id, UUID ownerId);

    /** Borra todas las sesiones del usuario (la base borra sus ejercicios en orden). */
    @Modifying
    @Query("delete from TrainingSession s where s.owner.id = :ownerId")
    int deleteAllByOwner(UUID ownerId);
}
