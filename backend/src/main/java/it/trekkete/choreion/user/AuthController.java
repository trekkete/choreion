package it.trekkete.choreion.user;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.project.EditLockService;
import it.trekkete.choreion.security.AuthUser;
import it.trekkete.choreion.security.JwtService;
import it.trekkete.choreion.security.RateLimits;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository users;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final PasswordResetService passwordReset;
    private final EditLockService locks;
    private final RateLimits rateLimits;
    /** Compared against when the email is unknown, so timing does not reveal registered emails. */
    private final String dummyHash;

    public AuthController(UserRepository users, UserService userService, PasswordEncoder passwordEncoder,
            JwtService jwtService, PasswordResetService passwordReset, EditLockService locks,
            RateLimits rateLimits) {
        this.users = users;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.passwordReset = passwordReset;
        this.locks = locks;
        this.rateLimits = rateLimits;
        this.dummyHash = passwordEncoder.encode("choreion-dummy-password");
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody UserRequests.Login request, HttpServletRequest http) {
        String email = UserService.normalizeEmail(request.email());
        String client = http.getRemoteAddr();
        rateLimits.checkLogin(email, client);
        User user = users.findByEmail(email).orElse(null);
        boolean matches = passwordEncoder.matches(request.password(),
                user != null ? user.getPasswordHash() : dummyHash);
        if (user == null || !matches || !user.isEnabled()) {
            rateLimits.loginFailed(email, client);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials", "Invalid email or password");
        }
        rateLimits.loginSucceeded(email);
        JwtService.IssuedToken token = jwtService.issue(user);
        return new LoginResponse(token.token(), token.expiresAt(), userService.toDto(user));
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal AuthUser user) {
        return userService.toDto(userService.get(user.id()));
    }

    /** The introduction of the first access was shown (or skipped): do not open it again (#55). */
    @PostMapping("/onboarding-seen")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void onboardingSeen(@AuthenticationPrincipal AuthUser user) {
        userService.markOnboardingSeen(user.id());
    }

    @PostMapping("/change-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal AuthUser user,
            @Valid @RequestBody UserRequests.ChangePassword request) {
        userService.changeOwnPassword(user.id(), request.currentPassword(), request.newPassword());
    }

    /** Tokens are stateless; logging out releases the user's edit locks (D39). */
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@AuthenticationPrincipal AuthUser user) {
        locks.releaseAll(user.id());
    }

    @PostMapping("/password-reset/request")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void requestPasswordReset(@Valid @RequestBody UserRequests.PasswordResetRequest request) {
        rateLimits.checkAndRecordReset(UserService.normalizeEmail(request.email()));
        passwordReset.request(request.email());
    }

    @PostMapping("/password-reset/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirmPasswordReset(@Valid @RequestBody UserRequests.PasswordResetConfirm request) {
        passwordReset.confirm(request.token(), request.newPassword());
    }

    public record LoginResponse(String token, Instant expiresAt, UserDto user) {
    }
}
