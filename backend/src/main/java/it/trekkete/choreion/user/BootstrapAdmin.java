package it.trekkete.choreion.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import it.trekkete.choreion.common.ChoreionProperties;
import it.trekkete.choreion.license.LicenseService;

/**
 * Creates the initial admin from configuration, only when no admin exists yet. Idempotent.
 */
@Component
public class BootstrapAdmin implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapAdmin.class);

    private final UserRepository users;
    private final UserService userService;
    private final ChoreionProperties properties;
    private final LicenseService licenses;

    public BootstrapAdmin(UserRepository users, UserService userService, ChoreionProperties properties,
            LicenseService licenses) {
        this.licenses = licenses;
        this.users = users;
        this.userService = userService;
        this.properties = properties;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.existsByRole(Role.ADMIN)) {
            return;
        }
        ChoreionProperties.BootstrapAdmin admin = properties.bootstrapAdmin();
        if (admin == null || isBlank(admin.email()) || isBlank(admin.password())) {
            log.warn("No admin user exists and CHOREION_ADMIN_EMAIL / CHOREION_ADMIN_PASSWORD are not set: "
                    + "nobody will be able to log in");
            return;
        }
        if (admin.password().length() < UserRequests.MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException("CHOREION_ADMIN_PASSWORD must be at least "
                    + UserRequests.MIN_PASSWORD_LENGTH + " characters");
        }
        String fullName = isBlank(admin.fullName()) ? "Admin" : admin.fullName();
        User created = userService.create(new UserRequests.Create(admin.email(), fullName, Role.ADMIN,
                admin.password()));
        // The first admin creates projects from day one (#92).
        licenses.grantPerpetualGold(created.getId(), "Licenza perpetua del primo amministratore");
        log.info("Bootstrap admin {} created", UserService.normalizeEmail(admin.email()));
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
