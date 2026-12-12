package it.trekkete.choreion.license;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Licensing settings (#42): length of the free trial and number of projects of the SILVER plan
 * (also used by the trial).
 */
@ConfigurationProperties(prefix = "choreion.licensing")
public record LicensingProperties(int trialDays, int silverMaxProjects) {

    public LicensingProperties {
        if (trialDays < 1) {
            trialDays = 7;
        }
        if (silverMaxProjects < 1) {
            silverMaxProjects = 1;
        }
    }
}
