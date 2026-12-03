package com.sticklab.model;

import java.text.Normalizer;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Ejercicio de un entrenador: la ficha técnica más la animación de la pizarra.
 * Solo título y deporte son obligatorios; el resto de la ficha se puede completar después.
 */
@Entity
@Table(name = "exercises", indexes = @Index(name = "idx_exercises_owner_updated", columnList = "owner_id, updated_at"))
public class Exercise {

    public static final int TITLE_MAX_LENGTH = 150;
    /** Largo máximo de la miniatura como data URL (unos 220 KB de PNG). */
    public static final int THUMBNAIL_MAX_LENGTH = 300_000;
    /** Largo máximo de la animación como texto JSON (un ejercicio grande ocupa unos 30.000). */
    public static final int ANIMATION_MAX_LENGTH = 500_000;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(nullable = false, length = TITLE_MAX_LENGTH)
    private String title;

    /** Título en minúsculas y sin tildes, para buscar sin importar cómo se escriba. Se calcula solo. */
    @Column(name = "search_title", nullable = false, length = TITLE_MAX_LENGTH)
    private String searchTitle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Sport sport;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Objective objective;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Category category;

    /** Cantidad de jugadores. */
    private Integer players;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private Intensity intensity;

    @Column(length = 1000)
    private String materials;

    /**
     * Animación de la pizarra (elementos, pasos, flechas, zonas) como JSON.
     * Su estructura se define en la tarea 3.1; hasta entonces se guarda tal cual llega.
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private String animation;

    /**
     * Miniatura del ejercicio para la biblioteca: PNG chico como data URL ("data:image/png;base64,...").
     * La genera el editor al guardar (Fase 3); null mientras no exista.
     */
    @Column(columnDefinition = "text")
    private String thumbnail;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Exercise() {
        // Requerido por JPA.
    }

    public Exercise(User owner) {
        this.owner = owner;
    }

    /** Minúsculas y sin tildes: "Definición" → "definicion". */
    public static String normalizeForSearch(String text) {
        String withoutAccents = Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return withoutAccents.toLowerCase(Locale.ROOT).trim();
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

    /** También actualiza la versión normalizada para la búsqueda. */
    public void setTitle(String title) {
        this.title = title;
        this.searchTitle = normalizeForSearch(title);
    }

    public Sport getSport() {
        return sport;
    }

    public void setSport(Sport sport) {
        this.sport = sport;
    }

    public Objective getObjective() {
        return objective;
    }

    public void setObjective(Objective objective) {
        this.objective = objective;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public Integer getPlayers() {
        return players;
    }

    public void setPlayers(Integer players) {
        this.players = players;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public Intensity getIntensity() {
        return intensity;
    }

    public void setIntensity(Intensity intensity) {
        this.intensity = intensity;
    }

    public String getMaterials() {
        return materials;
    }

    public void setMaterials(String materials) {
        this.materials = materials;
    }

    public String getAnimation() {
        return animation;
    }

    public void setAnimation(String animation) {
        this.animation = animation;
    }

    public String getThumbnail() {
        return thumbnail;
    }

    public void setThumbnail(String thumbnail) {
        this.thumbnail = thumbnail;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
