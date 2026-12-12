package com.sticklab.mapper;

import org.springframework.stereotype.Component;

import com.sticklab.dto.UserResponse;
import com.sticklab.model.LegalTerms;
import com.sticklab.model.User;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(),
                LegalTerms.CURRENT_VERSION.equals(user.getTermsVersion()), user.hasPassword(),
                user.getGoogleId() != null);
    }
}
