package it.trekkete.choreion.mail;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@RestController
@RequestMapping("/api/admin/smtp")
public class AdminSmtpController {

    private final MailService mailService;

    public AdminSmtpController(MailService mailService) {
        this.mailService = mailService;
    }

    @GetMapping
    public ResponseEntity<SmtpSettingsDto> get() {
        return ResponseEntity.of(mailService.getSettings());
    }

    @PutMapping
    public SmtpSettingsDto save(@Valid @RequestBody SmtpSettingsDto.Request settings) {
        return mailService.saveSettings(settings);
    }

    @PostMapping("/test")
    public ResponseEntity<Void> test(@Valid @RequestBody TestRequest request) {
        mailService.send(request.to(), "Choreion: email di prova",
                "Questa è un'email di prova inviata da Choreion: la configurazione SMTP funziona.");
        return ResponseEntity.noContent().build();
    }

    public record TestRequest(@NotBlank @Email String to) {
    }
}
