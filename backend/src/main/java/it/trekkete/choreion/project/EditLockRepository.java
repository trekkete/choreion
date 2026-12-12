package it.trekkete.choreion.project;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface EditLockRepository extends JpaRepository<EditLock, UUID> {

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from EditLock l where l.userId = :userId")
    int deleteAllByUserId(UUID userId);
}
