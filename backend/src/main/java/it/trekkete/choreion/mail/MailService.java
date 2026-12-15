package it.trekkete.choreion.mail;

import java.net.ConnectException;
import java.net.NoRouteToHostException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.Properties;

import javax.net.ssl.SSLException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.common.ApiExceptionWithDetails;
import jakarta.mail.AuthenticationFailedException;
import it.trekkete.choreion.security.CryptoService;

/**
 * Sends email through the SMTP server configured by admins from the UI (stored in the database).
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final SmtpSettingsRepository repository;
    private final CryptoService crypto;
    private final Clock clock;

    public MailService(SmtpSettingsRepository repository, CryptoService crypto, Clock clock) {
        this.repository = repository;
        this.crypto = crypto;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Optional<SmtpSettingsDto> getSettings() {
        return repository.findById(SmtpSettings.SINGLETON_ID).map(s -> new SmtpSettingsDto(
                s.getHost(), s.getPort(), s.getUsername(), s.getPasswordEncrypted() != null,
                s.getSecurity(), s.getFromAddress()));
    }

    @Transactional
    public SmtpSettingsDto saveSettings(SmtpSettingsDto.Request dto) {
        SmtpSettings settings = repository.findById(SmtpSettings.SINGLETON_ID).orElseGet(SmtpSettings::new);
        settings.setHost(dto.host().trim());
        settings.setPort(dto.port());
        settings.setUsername(blankToNull(dto.username()));
        if (dto.password() != null) {
            settings.setPasswordEncrypted(dto.password().isEmpty() ? null : crypto.encrypt(dto.password()));
        }
        settings.setSecurity(dto.security());
        settings.setFromAddress(dto.fromAddress().trim());
        settings.setUpdatedAt(Instant.now(clock));
        repository.save(settings);
        return getSettings().orElseThrow();
    }

    @Transactional(readOnly = true)
    public boolean isConfigured() {
        return repository.existsById(SmtpSettings.SINGLETON_ID);
    }

    /** Sends a plain-text email; fails with {@code smtp_not_configured} / {@code mail_failed}. */
    @Transactional(readOnly = true)
    public void send(String to, String subject, String body) {
        SmtpSettings settings = repository.findById(SmtpSettings.SINGLETON_ID)
                .orElseThrow(() -> ApiException.badRequest("smtp_not_configured", "SMTP is not configured"));
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(settings.getHost());
        sender.setPort(settings.getPort());
        sender.setUsername(settings.getUsername());
        if (settings.getPasswordEncrypted() != null) {
            sender.setPassword(crypto.decrypt(settings.getPasswordEncrypted()));
        }
        Properties props = sender.getJavaMailProperties();
        props.put("mail.smtp.auth", String.valueOf(settings.getUsername() != null));
        props.put("mail.smtp.connectiontimeout", "10000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");
        switch (settings.getSecurity()) {
            case STARTTLS -> {
                // Both: "required" alone does not start TLS with every JavaMail version.
                props.put("mail.smtp.starttls.enable", "true");
                props.put("mail.smtp.starttls.required", "true");
            }
            case SSL -> props.put("mail.smtp.ssl.enable", "true");
            case NONE -> { }
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(settings.getFromAddress());
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        try {
            sender.send(message);
        } catch (MailException e) {
            // Logged (never the password) so that a failure can be diagnosed on the server (#71).
            log.warn("Sending email via {}:{} ({}) failed: {}", settings.getHost(), settings.getPort(),
                    settings.getSecurity(), describe(e));
            throw failure(e, settings.getHost(), settings.getPort());
        }
    }

    /**
     * Turns a sending failure into an error the UI can explain: server unknown or unreachable (for
     * example a port blocked by the hosting), login refused, secure connection failed, other.
     */
    static ApiException failure(MailException e, String host, int port) {
        Map<String, Object> where = Map.of("host", host, "port", port);
        if (e instanceof MailAuthenticationException || has(e, AuthenticationFailedException.class)) {
            return new ApiExceptionWithDetails(HttpStatus.BAD_REQUEST, "mail_auth_failed",
                    "The email server refused the username or password", where);
        }
        if (has(e, UnknownHostException.class)) {
            return new ApiExceptionWithDetails(HttpStatus.BAD_REQUEST, "mail_unknown_host",
                    "Unknown email server " + host, where);
        }
        if (has(e, ConnectException.class) || has(e, SocketTimeoutException.class)
                || has(e, NoRouteToHostException.class)) {
            return new ApiExceptionWithDetails(HttpStatus.BAD_REQUEST, "mail_unreachable",
                    "The email server " + host + " does not answer on port " + port, where);
        }
        if (has(e, SSLException.class)) {
            return new ApiExceptionWithDetails(HttpStatus.BAD_REQUEST, "mail_tls_failed",
                    "Secure connection to " + host + ":" + port + " failed", where);
        }
        return new ApiExceptionWithDetails(HttpStatus.BAD_REQUEST, "mail_failed",
                "Sending email failed: " + describe(e), Map.of("reason", describe(e)));
    }

    private static boolean has(Throwable e, Class<? extends Throwable> type) {
        for (Throwable t = e; t != null; t = nextCause(t)) {
            if (type.isInstance(t)) {
                return true;
            }
        }
        return false;
    }

    /** JavaMail keeps the cause of a MessagingException in getNextException as well. */
    private static Throwable nextCause(Throwable t) {
        if (t instanceof jakarta.mail.MessagingException m && m.getNextException() != null && m.getNextException() != t) {
            return m.getNextException();
        }
        if (t instanceof MailException me && me instanceof org.springframework.mail.MailSendException send
                && !send.getFailedMessages().isEmpty()) {
            Exception first = send.getFailedMessages().values().iterator().next();
            if (first != t) {
                return first;
            }
        }
        return t.getCause() == t ? null : t.getCause();
    }

    /** The innermost message, which is the useful one (e.g. "Connection timed out"). */
    private static String describe(Throwable e) {
        Throwable last = e;
        int depth = 0;
        for (Throwable t = e; t != null && depth < 10; t = nextCause(t), depth++) {
            if (t.getMessage() != null) {
                last = t;
            }
        }
        return last.getClass().getSimpleName() + ": " + last.getMessage();
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
