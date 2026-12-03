package com.sticklab.model;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Un ejercicio dentro de una sesión, en una posición. El mismo ejercicio puede aparecer varias veces.
 * Si se borra el ejercicio, la base borra sola sus apariciones en las sesiones (ON DELETE CASCADE).
 */
@Entity
@Table(name = "training_session_items")
public class TrainingSessionItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private TrainingSession session;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercise_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Exercise exercise;

    /** Orden dentro de la sesión, empezando en 0. */
    @Column(nullable = false)
    private int position;

    protected TrainingSessionItem() {
        // Requerido por JPA.
    }

    TrainingSessionItem(TrainingSession session, Exercise exercise, int position) {
        this.session = session;
        this.exercise = exercise;
        this.position = position;
    }

    public UUID getId() {
        return id;
    }

    public Exercise getExercise() {
        return exercise;
    }

    public int getPosition() {
        return position;
    }
}
