package it.trekkete.choreion.security;

import java.util.UUID;

import it.trekkete.choreion.user.Role;
import it.trekkete.choreion.user.User;

/**
 * The authenticated principal, loaded from the database on every request so that role changes and
 * disabled accounts take effect immediately.
 */
public record AuthUser(UUID id, String email, String fullName, Role role) {

    public static AuthUser of(User user) {
        return new AuthUser(user.getId(), user.getEmail(), user.getFullName(), user.getRole());
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
