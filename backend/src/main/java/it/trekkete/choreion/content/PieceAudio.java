package it.trekkete.choreion.content;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Audio file of a piece (D73). Load it only when the bytes are needed. */
@Entity
@Table(name = "piece_audio")
public class PieceAudio {

    @Id
    @Column(name = "piece_id")
    private UUID pieceId;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(nullable = false)
    private String mime;

    @Column(name = "size_bytes", nullable = false)
    private int sizeBytes;

    @Column(nullable = false)
    private byte[] content;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt;

    protected PieceAudio() {
    }

    public PieceAudio(UUID pieceId, String fileName, String mime, byte[] content, Instant uploadedAt) {
        this.pieceId = pieceId;
        this.fileName = fileName;
        this.mime = mime;
        this.content = content;
        this.sizeBytes = content.length;
        this.uploadedAt = uploadedAt;
    }

    public UUID getPieceId() { return pieceId; }
    public String getFileName() { return fileName; }
    public String getMime() { return mime; }
    public int getSizeBytes() { return sizeBytes; }
    public byte[] getContent() { return content; }
    public Instant getUploadedAt() { return uploadedAt; }

    /** Metadata of an audio file, without the bytes. */
    public record Info(UUID pieceId, String fileName, String mime, int sizeBytes) {
    }
}
