package com.sticklab.service;

import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sticklab.dto.ChangeEmailRequest;
import com.sticklab.dto.ChangePasswordRequest;
import com.sticklab.dto.DeleteAccountRequest;
import com.sticklab.dto.UpdateProfileRequest;
import com.sticklab.dto.UserResponse;
import com.sticklab.exception.ConflictException;
import com.sticklab.exception.InvalidFieldException;
import com.sticklab.exception.UnauthorizedException;
import com.sticklab.mapper.UserMapper;
import com.sticklab.model.LegalTerms;
import com.sticklab.model.User;
import com.sticklab.repository.ExerciseRepository;
import com.sticklab.repository.TrainingSessionRepository;
import com.sticklab.repository.UserRepository;

/** La cuenta del usuario logueado: sus datos, la aceptación de los términos y la baja. */
@Service
public class UserService {

    private static final String WRONG_PASSWORD = "La contraseña no es correcta.";

    private final UserRepository userRepository;
    private final ExerciseRepository exerciseRepository;
    private final TrainingSessionRepository sessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;

    public UserService(UserRepository userRepository, ExerciseRepository exerciseRepository,
            TrainingSessionRepository sessionRepository, PasswordEncoder passwordEncoder, UserMapper userMapper) {
        this.userRepository = userRepository;
        this.exerciseRepository = exerciseRepository;
        this.sessionRepository = sessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.userMapper = userMapper;
    }

    @Transactional(readOnly = true)
    public UserResponse getById(UUID id) {
        return userMapper.toResponse(find(id));
    }

    @Transactional
    public UserResponse updateProfile(UUID id, UpdateProfileRequest request) {
        User user = find(id);
        user.setName(request.name());
        return userMapper.toResponse(user);
    }

    @Transactional
    public UserResponse changeEmail(UUID id, ChangeEmailRequest request) {
        User user = find(id);
        checkPassword(user, request.currentPassword(), "currentPassword");
        String email = AuthService.normalizeEmail(request.email());
        if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
            throw new ConflictException("Ya existe una cuenta con ese email.");
        }
        user.setEmail(email);
        return userMapper.toResponse(user);
    }

    @Transactional
    public void changePassword(UUID id, ChangePasswordRequest request) {
        User user = find(id);
        checkPassword(user, request.currentPassword(), "currentPassword");
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
    }

    /** Acepta la versión vigente de los términos y la política de privacidad (cuentas que no la aceptaron). */
    @Transactional
    public UserResponse acceptTerms(UUID id) {
        User user = find(id);
        user.acceptTerms(LegalTerms.CURRENT_VERSION);
        return userMapper.toResponse(user);
    }

    /** Borra la cuenta y todo lo suyo (sesiones y ejercicios), sin vuelta atrás. */
    @Transactional
    public void delete(UUID id, DeleteAccountRequest request) {
        User user = find(id);
        checkPassword(user, request.password(), "password");
        sessionRepository.deleteAllByOwner(id);
        exerciseRepository.deleteAllByOwner(id);
        userRepository.delete(user);
    }

    /**
     * El usuario del token. Si ya no existe (dio de baja la cuenta, o la base es otra), el token no sirve:
     * 401, y el frontend cierra la sesión.
     */
    private User find(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new UnauthorizedException("Tu cuenta ya no existe."));
    }

    private void checkPassword(User user, String password, String field) {
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new InvalidFieldException(field, WRONG_PASSWORD);
        }
    }
}
