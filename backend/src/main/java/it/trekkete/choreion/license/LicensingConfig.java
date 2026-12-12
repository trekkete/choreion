package it.trekkete.choreion.license;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(LicensingProperties.class)
public class LicensingConfig {
}
