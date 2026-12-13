package it.trekkete.choreion.mail;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.util.Map;

import javax.net.ssl.SSLHandshakeException;

import org.junit.jupiter.api.Test;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailSendException;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.common.ApiExceptionWithDetails;
import jakarta.mail.MessagingException;

class MailServiceTests {

    /** As JavaMail reports a failed connection: a MessagingException with the socket error inside. */
    private static MailSendException connectionFailure(Exception cause) {
        MessagingException m = new MessagingException("Couldn't connect to host, port: smtps.example.org, 465", cause);
        return new MailSendException("Mail server connection failed", m);
    }

    private static ApiExceptionWithDetails failure(Exception e) {
        ApiException api = MailService.failure((org.springframework.mail.MailException) e, "smtps.example.org", 465);
        return (ApiExceptionWithDetails) api;
    }

    @Test
    void aBlockedPortOrATimeoutIsReportedAsUnreachable() {
        assertThat(failure(connectionFailure(new SocketTimeoutException("Connect timed out"))).getCode())
                .isEqualTo("mail_unreachable");
        ApiExceptionWithDetails refused = failure(connectionFailure(new ConnectException("Connection refused")));
        assertThat(refused.getCode()).isEqualTo("mail_unreachable");
        assertThat(refused.getDetails()).isEqualTo(Map.of("host", "smtps.example.org", "port", 465));
    }

    @Test
    void otherCausesHaveTheirOwnCodes() {
        assertThat(failure(connectionFailure(new UnknownHostException("smtps.example.org"))).getCode())
                .isEqualTo("mail_unknown_host");
        assertThat(failure(connectionFailure(new SSLHandshakeException("PKIX path building failed"))).getCode())
                .isEqualTo("mail_tls_failed");
        assertThat(failure(new MailAuthenticationException("535 Authentication failed")).getCode())
                .isEqualTo("mail_auth_failed");
        ApiExceptionWithDetails other = failure(new MailSendException("554 Message rejected"));
        assertThat(other.getCode()).isEqualTo("mail_failed");
        assertThat(other.getDetails().get("reason").toString()).contains("554 Message rejected");
    }
}
