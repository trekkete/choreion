package it.trekkete.choreion.user;

import java.time.Instant;
import java.util.UUID;

/**
 * {@code onboardingSeen}: the introduction of the first access was already shown (#55);
 * {@code editsProjects}: owner or editor of at least one project (#91), for the introduction.
 */
public record UserDto(UUID id, String email, String fullName, Role role, boolean enabled, Instant createdAt,
        boolean onboardingSeen, boolean editsProjects) {

    public static UserDto of(User user, boolean editsProjects) {
        return new UserDto(user.getId(), user.getEmail(), user.getFullName(), user.getRole(),
                user.isEnabled(), user.getCreatedAt(), user.getOnboardingSeenAt() != null, editsProjects);
    }
}
