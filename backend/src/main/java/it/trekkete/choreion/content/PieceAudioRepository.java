package it.trekkete.choreion.content;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PieceAudioRepository extends JpaRepository<PieceAudio, UUID> {

    @Query("select new it.trekkete.choreion.content.PieceAudio$Info(a.pieceId, a.fileName, a.mime, a.sizeBytes) "
            + "from PieceAudio a where a.pieceId in :pieceIds")
    List<PieceAudio.Info> findInfoByPieceIdIn(Collection<UUID> pieceIds);

    List<PieceAudio> findAllByPieceIdIn(Collection<UUID> pieceIds);
}
