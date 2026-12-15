package it.trekkete.choreion.project;

import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.common.ApiExceptionWithDetails;
import it.trekkete.choreion.settings.AppSettingsService;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.user.User;
import it.trekkete.choreion.user.UserRepository;

/**
 * One editor at a time per project (decision D24/D39). The lock is acquired when entering editor
 * mode, kept alive by heartbeats, released when switching to playback or logging out, and expires
 * after {@code choreion.lock-ttl} without heartbeats (closed browser). The owner (or an admin with an
 * approved access) can force-release it.
 */
@Service
@Transactional
public class EditLockService {

    private final EditLockRepository locks;
    private final UserRepository users;
    private final ProjectAccess access;
    private final AppSettingsService settings;
    private final Clock clock;

    public EditLockService(EditLockRepository locks, UserRepository users, ProjectAccess access,
            AppSettingsService settings, Clock clock) {
        this.locks = locks;
        this.users = users;
        this.access = access;
        this.settings = settings;
        this.clock = clock;
    }

    /** Acquires the lock or refreshes it if already held by the user. */
    public LockStatus acquire(AuthUser user, UUID projectId) {
        access.requireEdit(user, projectId);
        Instant now = Instant.now(clock);
        EditLock lock = locks.findById(projectId).orElse(null);
        if (lock == null) {
            lock = locks.save(new EditLock(projectId, user.id(), now));
        } else if (lock.getUserId().equals(user.id())) {
            lock.heartbeat(now);
        } else if (isExpired(lock, now)) {
            lock.takeOver(user.id(), now);
        } else {
            throw lockedBy(lock);
        }
        return toStatus(lock, user, now);
    }

    public void release(AuthUser user, UUID projectId, boolean force) {
        Project project = access.requireView(user, projectId);
        locks.findById(projectId).ifPresent(lock -> {
            if (lock.getUserId().equals(user.id())) {
                locks.delete(lock);
            } else if (force) {
                ProjectRole role = access.roleOf(user, project);
                if (role != ProjectRole.OWNER && role != ProjectRole.ADMIN) {
                    throw ApiException.forbidden();
                }
                locks.delete(lock);
            }
        });
    }

    /** When a member loses the right to edit. */
    public void releaseIfHeldBy(UUID projectId, UUID userId) {
        locks.findById(projectId).filter(l -> l.getUserId().equals(userId)).ifPresent(locks::delete);
    }

    /** When the project gets blocked (#92). */
    public void releaseAllOf(UUID projectId) {
        locks.findById(projectId).ifPresent(locks::delete);
    }

    public void releaseAll(UUID userId) {
        locks.deleteAllByUserId(userId);
    }

    @Transactional(readOnly = true)
    public LockStatus status(AuthUser user, UUID projectId) {
        access.requireView(user, projectId);
        Instant now = Instant.now(clock);
        return locks.findById(projectId)
                .filter(lock -> !isExpired(lock, now))
                .map(lock -> toStatus(lock, user, now))
                .orElse(LockStatus.UNLOCKED);
    }

    /** Throws unless the user can edit the project and currently holds a live lock on it. */
    @Transactional(readOnly = true)
    public Project requireLock(AuthUser user, UUID projectId) {
        Project project = access.requireEdit(user, projectId);
        Instant now = Instant.now(clock);
        EditLock lock = locks.findById(projectId).orElse(null);
        if (lock == null || isExpired(lock, now)) {
            throw new ApiException(HttpStatus.LOCKED, "lock_required",
                    "Enter editor mode (acquire the edit lock) before modifying the project");
        }
        if (!lock.getUserId().equals(user.id())) {
            throw lockedBy(lock);
        }
        return project;
    }

    private boolean isExpired(EditLock lock, Instant now) {
        return lock.getHeartbeatAt().plus(settings.lockTtl()).isBefore(now);
    }

    private ApiException lockedBy(EditLock lock) {
        String holder = users.findById(lock.getUserId()).map(User::getFullName).orElse("?");
        return new ApiExceptionWithDetails(HttpStatus.LOCKED, "locked_by_other",
                "The project is being edited by " + holder,
                Map.of("holderId", lock.getUserId(), "holderName", holder));
    }

    private LockStatus toStatus(EditLock lock, AuthUser user, Instant now) {
        String holder = users.findById(lock.getUserId()).map(User::getFullName).orElse("?");
        return new LockStatus(true, lock.getUserId(), holder, lock.getUserId().equals(user.id()),
                lock.getAcquiredAt(), lock.getHeartbeatAt().plus(settings.lockTtl()));
    }

    public record LockStatus(boolean locked, UUID holderId, String holderName, boolean mine,
            Instant acquiredAt, Instant expiresAt) {

        static final LockStatus UNLOCKED = new LockStatus(false, null, null, false, null, null);
    }
}
