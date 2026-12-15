package it.trekkete.choreion.license;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import it.trekkete.choreion.license.LicenseDtos.CreateRequest;
import it.trekkete.choreion.license.LicenseDtos.EntitlementDto;
import it.trekkete.choreion.license.LicenseDtos.LicenseDto;
import it.trekkete.choreion.license.LicenseDtos.SettingsDto;
import it.trekkete.choreion.license.LicenseDtos.UpdateRequest;
import it.trekkete.choreion.security.AuthUser;

/** Licenses, admin only (enforced by the security configuration on /api/admin/**). */
@RestController
@RequestMapping("/api/admin/licenses")
public class AdminLicenseController {

    private final LicenseService service;

    public AdminLicenseController(LicenseService service) {
        this.service = service;
    }

    @GetMapping
    public List<LicenseDto> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return service.list(activeOnly);
    }

    @GetMapping("/settings")
    public SettingsDto settings() {
        return service.settings();
    }

    @GetMapping("/entitlement/{userId}")
    public EntitlementDto entitlement(@PathVariable UUID userId) {
        return service.entitlement(userId).orElse(null);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LicenseDto create(@AuthenticationPrincipal AuthUser admin, @Valid @RequestBody CreateRequest request) {
        return service.create(request, admin.id());
    }

    @PutMapping("/{id}")
    public LicenseDto update(@PathVariable UUID id, @Valid @RequestBody UpdateRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/revoke")
    public LicenseDto revoke(@PathVariable UUID id) {
        return service.revoke(id);
    }
}
