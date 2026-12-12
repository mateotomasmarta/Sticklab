package com.sticklab.model;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Entrenador con cuenta en StickLab. La tabla se llama "users" porque "user" es palabra reservada en Postgres. */
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    /** Siempre en minúsculas y sin espacios alrededor. */
    @Column(nullable = false, unique = true, length = 254)
    private String email;

    /**
     * Hash BCrypt de la contraseña; nunca se guarda la contraseña en texto plano.
     * Null si la cuenta se creó con Google y todavía no creó una contraseña.
     */
    @Column(name = "password_hash", length = 100)
    private String passwordHash;

    /** Id de la cuenta de Google vinculada ("sub" del token de Google), o null. */
    @Column(name = "google_id", unique = true)
    private String googleId;

    /** Cuándo aceptó los términos y la política de privacidad, y qué versión (null si nunca). */
    @Column(name = "terms_accepted_at")
    private Instant termsAcceptedAt;

    @Column(name = "terms_version", length = 20)
    private String termsVersion;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected User() {
        // Requerido por JPA.
    }

    public User(String name, String email, String passwordHash) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getGoogleId() {
        return googleId;
    }

    public boolean hasPassword() {
        return passwordHash != null;
    }

    /** Vincula la cuenta de Google: desde ahí puede ingresar con Google. */
    public void linkGoogle(String googleId) {
        this.googleId = googleId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getTermsAcceptedAt() {
        return termsAcceptedAt;
    }

    public String getTermsVersion() {
        return termsVersion;
    }

    public void setName(String name) {
        this.name = name;
    }

    /** Ya normalizado (minúsculas, sin espacios). */
    public void setEmail(String email) {
        this.email = email;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    /** Registra que aceptó la versión indicada, ahora. */
    public void acceptTerms(String version) {
        this.termsVersion = version;
        this.termsAcceptedAt = Instant.now();
    }
}
