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
 * Un ítem de una sesión, en una posición: un ejercicio (con una nota opcional para esa sesión) o un bloque de
 * texto. El mismo ejercicio puede aparecer varias veces. Si se borra el ejercicio, la base borra sola sus
 * apariciones en las sesiones (ON DELETE CASCADE).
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

    public static final int TEXT_MAX_LENGTH = 1000;
    public static final int NOTE_MAX_LENGTH = 300;

    /** El ejercicio, o null si es un bloque de texto. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Exercise exercise;

    /** Texto del bloque (solo en los bloques de texto). */
    @Column(length = TEXT_MAX_LENGTH)
    private String text;

    /** Nota del entrenador para este ejercicio en esta sesión (opcional). */
    @Column(length = NOTE_MAX_LENGTH)
    private String note;

    /** Orden dentro de la sesión, empezando en 0. */
    @Column(nullable = false)
    private int position;

    protected TrainingSessionItem() {
        // Requerido por JPA.
    }

    TrainingSessionItem(TrainingSession session, Exercise exercise, String text, String note, int position) {
        this.session = session;
        this.exercise = exercise;
        this.text = text;
        this.note = note;
        this.position = position;
    }

    public boolean isText() {
        return exercise == null;
    }

    public String getText() {
        return text;
    }

    public String getNote() {
        return note;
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
