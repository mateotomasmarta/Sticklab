package com.sticklab.model;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * Sesión de entrenamiento: una lista ordenada de ejercicios del mismo entrenador.
 * Fecha, deporte y categoría son opcionales e informativos; puede mezclar ejercicios de distintos deportes.
 */
@Entity
@Table(name = "training_sessions")
public class TrainingSession {

    public static final int TITLE_MAX_LENGTH = 150;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = TITLE_MAX_LENGTH)
    private String title;

    private LocalDate date;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Sport sport;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Category category;

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<TrainingSessionItem> items = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected TrainingSession() {
        // Requerido por JPA.
    }

    public TrainingSession(User owner) {
        this.owner = owner;
    }

    /** Vacía la lista para volver a armarla en orden con {@link #addExercise} y {@link #addText}. */
    public void clearItems() {
        items.clear();
        // Cambiar solo los ítems no modifica columnas de la sesión; se fuerza la fecha de modificación.
        this.updatedAt = Instant.now();
    }

    /** Agrega un ejercicio al final, con una nota opcional. */
    public void addExercise(Exercise exercise, String note) {
        items.add(new TrainingSessionItem(this, exercise, null, note, items.size()));
    }

    /** Agrega un bloque de texto al final. */
    public void addText(String text) {
        items.add(new TrainingSessionItem(this, null, text, null, items.size()));
    }

    /** Cuántos ejercicios tiene (sin contar los bloques de texto). */
    public int getExerciseCount() {
        return (int) items.stream().filter(item -> !item.isText()).count();
    }

    /** Suma de las duraciones de los ejercicios que la tienen cargada. */
    public int getTotalMinutes() {
        return items.stream()
                .filter(item -> !item.isText())
                .map(item -> item.getExercise().getDurationMinutes())
                .filter(Objects::nonNull)
                .mapToInt(Integer::intValue)
                .sum();
    }

    public UUID getId() {
        return id;
    }

    public User getOwner() {
        return owner;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public Sport getSport() {
        return sport;
    }

    public void setSport(Sport sport) {
        this.sport = sport;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public List<TrainingSessionItem> getItems() {
        return Collections.unmodifiableList(items);
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
