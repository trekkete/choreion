package it.trekkete.choreion.mail;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.Properties;

import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.security.CryptoService;

/**
 * Sends email through the SMTP server configured by admins from the UI (stored in the database).
 */
@Service
public class MailService {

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
            case STARTTLS -> props.put("mail.smtp.starttls.required", "true");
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
            throw ApiException.badRequest("mail_failed", "Sending email failed: " + e.getMessage());
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
