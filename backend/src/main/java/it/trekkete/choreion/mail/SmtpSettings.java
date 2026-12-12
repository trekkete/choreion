package it.trekkete.choreion.mail;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Single-row SMTP configuration (id is always 1). */
@Entity
@Table(name = "smtp_settings")
public class SmtpSettings {

    public static final short SINGLETON_ID = 1;

    @Id
    private Short id = SINGLETON_ID;

    @Column(nullable = false)
    private String host;

    @Column(nullable = false)
    private int port;

    private String username;

    @Column(name = "password_encrypted")
    private String passwordEncrypted;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SmtpSecurity security;

    @Column(name = "from_address", nullable = false)
    private String fromAddress;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Short getId() { return id; }
    public String getHost() { return host; }
    public void setHost(String host) { this.host = host; }
    public int getPort() { return port; }
    public void setPort(int port) { this.port = port; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPasswordEncrypted() { return passwordEncrypted; }
    public void setPasswordEncrypted(String passwordEncrypted) { this.passwordEncrypted = passwordEncrypted; }
    public SmtpSecurity getSecurity() { return security; }
    public void setSecurity(SmtpSecurity security) { this.security = security; }
    public String getFromAddress() { return fromAddress; }
    public void setFromAddress(String fromAddress) { this.fromAddress = fromAddress; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
