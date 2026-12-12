package it.trekkete.choreion.common;

import java.util.Map;

import org.springframework.http.HttpStatus;

/**
 * An {@link ApiException} carrying extra properties for the problem detail body.
 */
public class ApiExceptionWithDetails extends ApiException {

    private final Map<String, Object> details;

    public ApiExceptionWithDetails(HttpStatus status, String code, String message, Map<String, Object> details) {
        super(status, code, message);
        this.details = Map.copyOf(details);
    }

    public Map<String, Object> getDetails() {
        return details;
    }
}
