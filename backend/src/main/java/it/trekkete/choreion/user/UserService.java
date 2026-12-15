package it.trekkete.choreion.user;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.project.ProjectMemberRepository;
import it.trekkete.choreion.project.ProjectRepository;
import it.trekkete.choreion.project.ProjectRole;

@Service
@Transactional
public class UserService {

    private final UserRepository users;
    private final ProjectRepository projects;
    private final ProjectMemberRepository members;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public UserService(UserRepository users, ProjectRepository projects, ProjectMemberRepository members,
            PasswordEncoder passwordEncoder, Clock clock) {
        this.projects = projects;
        this.members = members;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public UserDto toDto(User user) {
        boolean edits = user.getRole() == Role.ADMIN || projects.existsByOwnerId(user.getId())
                || members.existsByUserIdAndRole(user.getId(), ProjectRole.EDITOR);
        return UserDto.of(user, edits);
    }

    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional(readOnly = true)
    public List<UserDto> list() {
        return users.findAllByOrderByFullNameAsc().stream().map(this::toDto).toList();
    }

    /** Records that the user saw (or skipped) the introduction; the first time only. */
    public void markOnboardingSeen(UUID id) {
        User user = get(id);
        if (user.getOnboardingSeenAt() == null) {
            user.setOnboardingSeenAt(Instant.now(clock));
        }
    }

    @Transactional(readOnly = true)
    public User get(UUID id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
    }

    public User create(UserRequests.Create request) {
        String email = normalizeEmail(request.email());
        if (users.existsByEmail(email)) {
            throw ApiException.conflict("email_taken", "A user with this email already exists");
        }
        User user = new User(UUID.randomUUID(), email, passwordEncoder.encode(request.password()),
                request.fullName().trim(), request.role(), Instant.now(clock));
        // Created by an admin: the address counts as verified (#94).
        user.setEmailVerifiedAt(Instant.now(clock));
        return users.save(user);
    }

    public User update(UUID id, UserRequests.Update request, UUID actingUserId) {
        User user = get(id);
        String email = normalizeEmail(request.email());
        if (!email.equals(user.getEmail()) && users.existsByEmail(email)) {
            throw ApiException.conflict("email_taken", "A user with this email already exists");
        }
        boolean losesAdmin = user.getRole() == Role.ADMIN && user.isEnabled()
                && (request.role() != Role.ADMIN || !request.enabled());
        if (losesAdmin) {
            if (user.getId().equals(actingUserId)) {
                throw ApiException.badRequest("cannot_demote_self", "Admins cannot demote or disable themselves");
            }
            requireAnotherActiveAdmin();
        }
        user.setEmail(email);
        user.setFullName(request.fullName().trim());
        user.setRole(request.role());
        user.setEnabled(request.enabled());
        user.touch(Instant.now(clock));
        return user;
    }

    public void setPassword(UUID id, String newPassword) {
        User user = get(id);
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.touch(Instant.now(clock));
    }

    public void changeOwnPassword(UUID id, String currentPassword, String newPassword) {
        User user = get(id);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw ApiException.badRequest("wrong_password", "Current password is wrong");
        }
        setPassword(id, newPassword);
    }

    public void delete(UUID id, UUID actingUserId) {
        User user = get(id);
        if (user.getId().equals(actingUserId)) {
            throw ApiException.badRequest("cannot_delete_self", "Admins cannot delete themselves");
        }
        if (user.getRole() == Role.ADMIN && user.isEnabled()) {
            requireAnotherActiveAdmin();
        }
        if (projects.existsByOwnerId(id)) {
            // Projects are never deleted with their owner (#91): delete or hand them over first.
            throw ApiException.conflict("user_owns_projects", "The user owns projects");
        }
        users.delete(user);
    }

    private void requireAnotherActiveAdmin() {
        if (users.countByRoleAndEnabledTrue(Role.ADMIN) <= 1) {
            throw ApiException.badRequest("last_admin", "At least one active admin must remain");
        }
    }
}
