package it.trekkete.choreion.settings;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import it.trekkete.choreion.security.AuthUser;
import jakarta.validation.Valid;

/** Application configuration (#51), admin only (SecurityConfig: /api/admin/**). */
@RestController
@RequestMapping("/api/admin/settings")
public class AdminSettingsController {

    private final AppSettingsService service;

    public AdminSettingsController(AppSettingsService service) {
        this.service = service;
    }

    @GetMapping
    public AppSettingsDto.Response get() {
        return service.get();
    }

    @PutMapping
    public AppSettingsDto.Response save(@Valid @RequestBody AppSettingsDto.Values values,
            @AuthenticationPrincipal AuthUser user) {
        return service.save(values, user.id());
    }
}
