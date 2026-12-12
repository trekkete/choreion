package it.trekkete.choreion.license;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LicenseRepository extends JpaRepository<License, UUID> {

    List<License> findAllByOrderByCreatedAtDesc();

    List<License> findByUserId(UUID userId);
}
