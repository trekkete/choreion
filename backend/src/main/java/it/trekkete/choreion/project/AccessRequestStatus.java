package it.trekkete.choreion.project;

/** State of an admin's request to access a project of someone else (D89). */
public enum AccessRequestStatus {
    PENDING, APPROVED, DENIED, REVOKED, WITHDRAWN
}
