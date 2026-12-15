package it.trekkete.choreion.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Request bodies for user management and authentication. */
public final class UserRequests {

    public static final int MIN_PASSWORD_LENGTH = 8;

    private UserRequests() {
    }

    public record Create(
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(max = 200) String fullName,
            @NotNull Role role,
            @NotBlank @Size(min = MIN_PASSWORD_LENGTH, max = 200) String password) {
    }

    public record Update(
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(max = 200) String fullName,
            @NotNull Role role,
            boolean enabled) {
    }

    public record SetPassword(@NotBlank @Size(min = MIN_PASSWORD_LENGTH, max = 200) String password) {
    }

    public record ChangePassword(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = MIN_PASSWORD_LENGTH, max = 200) String newPassword) {
    }

    public record Login(@NotBlank String email, @NotBlank String password) {
    }

    /** Public registration (#94): terms and minimum age must be accepted; {@code next} = an invitation. */
    public record Register(
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(max = 200) String fullName,
            @NotBlank @Size(min = MIN_PASSWORD_LENGTH, max = 200) String password,
            boolean acceptTerms,
            boolean ageConfirmed,
            @NotBlank @Size(max = 40) String termsVersion,
            @Size(max = 200) String next) {
    }

    public record ResendVerification(@NotBlank @Email String email, @Size(max = 200) String next) {
    }

    public record VerifyEmail(@NotBlank @Size(max = 100) String token) {
    }

    public record DeleteAccount(@NotBlank String password) {
    }

    public record PasswordResetRequest(@NotBlank @Email String email) {
    }

    public record PasswordResetConfirm(
            @NotBlank String token,
            @NotBlank @Size(min = MIN_PASSWORD_LENGTH, max = 200) String newPassword) {
    }
}
