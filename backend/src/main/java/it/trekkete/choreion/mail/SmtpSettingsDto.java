package it.trekkete.choreion.mail;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * SMTP settings as returned to the admin UI. The password is never returned: {@code hasPassword}
 * tells whether one is stored.
 */
public record SmtpSettingsDto(String host, int port, String username, boolean hasPassword,
        SmtpSecurity security, String fromAddress) {

    /**
     * Update request. {@code password == null} keeps the stored password, an empty string clears it.
     */
    public record Request(
            @NotBlank @Size(max = 255) String host,
            @Min(1) @Max(65535) int port,
            @Size(max = 255) String username,
            @Size(max = 500) String password,
            @NotNull SmtpSecurity security,
            @NotBlank @Email @Size(max = 320) String fromAddress) {
    }
}
