package it.trekkete.choreion.user;

import java.time.Instant;
import java.util.UUID;

public record UserDto(UUID id, String email, String fullName, Role role, boolean enabled, Instant createdAt) {

    public static UserDto of(User user) {
        return new UserDto(user.getId(), user.getEmail(), user.getFullName(), user.getRole(),
                user.isEnabled(), user.getCreatedAt());
    }
}
