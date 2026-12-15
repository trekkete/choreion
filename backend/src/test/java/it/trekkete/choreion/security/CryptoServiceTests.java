package it.trekkete.choreion.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;

import org.junit.jupiter.api.Test;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.common.ChoreionProperties;

class CryptoServiceTests {

    private static ChoreionProperties withKey(String key) {
        return new ChoreionProperties(null, null, key, "http://x", null, Duration.ofMinutes(2), Duration.ofHours(1));
    }

    @Test
    void roundTrip() {
        CryptoService crypto = new CryptoService(withKey("MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE="));
        String encrypted = crypto.encrypt("smtp-password");
        assertThat(encrypted).doesNotContain("smtp-password");
        assertThat(crypto.encrypt("smtp-password")).isNotEqualTo(encrypted);
        assertThat(crypto.decrypt(encrypted)).isEqualTo("smtp-password");
    }

    @Test
    void missingKeyIsReportedOnUse() {
        CryptoService crypto = new CryptoService(withKey(""));
        assertThat(crypto.isConfigured()).isFalse();
        assertThatThrownBy(() -> crypto.encrypt("x")).isInstanceOf(ApiException.class);
    }
}
