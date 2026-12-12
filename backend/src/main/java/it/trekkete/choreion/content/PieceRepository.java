package it.trekkete.choreion.content;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PieceRepository extends JpaRepository<Piece, UUID> {

    List<Piece> findAllByProjectIdOrderBySortOrderAsc(UUID projectId);

    @Query("select coalesce(max(p.sortOrder), 0) from Piece p where p.projectId = :projectId")
    int maxSortOrder(UUID projectId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Piece p where p.projectId = :projectId")
    void deleteAllByProjectId(UUID projectId);
}
