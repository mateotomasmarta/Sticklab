package com.sticklab.service;

import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sticklab.dto.AuthResponse;
import com.sticklab.dto.GoogleLoginRequest;
import com.sticklab.dto.LoginRequest;
import com.sticklab.dto.RegisterRequest;
import com.sticklab.exception.ConflictException;
import com.sticklab.exception.UnauthorizedException;
import com.sticklab.mapper.UserMapper;
import com.sticklab.model.LegalTerms;
import com.sticklab.model.User;
import com.sticklab.repository.UserRepository;
import com.sticklab.security.GoogleTokenVerifier;
import com.sticklab.security.GoogleTokenVerifier.GoogleIdentity;
import com.sticklab.security.TokenService;

/** Registro y login. Ambos devuelven un JWT para que el usuario quede logueado. */
@Service
public class AuthService {

    private static final String INVALID_CREDENTIALS = "El email o la contraseña son incorrectos.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final UserMapper userMapper;
    private final GoogleTokenVerifier googleTokenVerifier;

    /** Hash de referencia para comparar aunque el email no exista, y así no revelar qué emails están registrados por el tiempo de respuesta. */
    private final String dummyHash;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
            TokenService tokenService, UserMapper userMapper, GoogleTokenVerifier googleTokenVerifier) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.userMapper = userMapper;
        this.googleTokenVerifier = googleTokenVerifier;
        this.dummyHash = passwordEncoder.encode("sticklab-dummy-password");
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("Ya existe una cuenta con ese email.");
        }
        User user = new User(request.name(), email, passwordEncoder.encode(request.password()));
        user.acceptTerms(LegalTerms.CURRENT_VERSION);
        userRepository.save(user);
        return buildResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(normalizeEmail(request.email())).orElse(null);
        // Sin usuario o sin contraseña (cuenta solo con Google) se compara igual, para tardar lo mismo.
        boolean hasPassword = user != null && user.hasPassword();
        String hash = hasPassword ? user.getPasswordHash() : dummyHash;
        boolean matches = passwordEncoder.matches(request.password(), hash);
        if (!hasPassword || !matches) {
            throw new UnauthorizedException(INVALID_CREDENTIALS);
        }
        return buildResponse(user);
    }

    /**
     * Ingreso con Google. Busca la cuenta vinculada a esa cuenta de Google; si no hay, la del mismo email
     * (y la vincula) y, si tampoco, crea una sin contraseña. Una cuenta nueva no aceptó los términos:
     * el frontend se los pide al entrar.
     */
    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        GoogleIdentity google = googleTokenVerifier.verify(request.credential());
        User user = userRepository.findByGoogleId(google.id()).orElse(null);
        if (user == null) {
            if (!google.emailVerified() || google.email() == null) {
                throw new UnauthorizedException("Tu cuenta de Google no tiene el email verificado.");
            }
            String email = normalizeEmail(google.email());
            user = userRepository.findByEmail(email)
                    .orElseGet(() -> new User(googleName(google, email), email, null));
            user.linkGoogle(google.id());
            userRepository.save(user);
        }
        return buildResponse(user);
    }

    /** El nombre de la cuenta de Google o, si no tiene, lo que va antes de la arroba. */
    private static String googleName(GoogleIdentity google, String email) {
        String name = google.name() != null && !google.name().isBlank() ? google.name().trim()
                : email.substring(0, email.indexOf('@'));
        return name.length() > 100 ? name.substring(0, 100) : name;
    }

    private AuthResponse buildResponse(User user) {
        TokenService.IssuedToken token = tokenService.issue(user.getId(), user.getEmail());
        return new AuthResponse(token.value(), token.expiresAt(), userMapper.toResponse(user));
    }

    static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
