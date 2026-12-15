package it.trekkete.choreion.license;

/**
 * Where a license comes from: assigned by an admin, from the payment provider (later), or started
 * by the user themselves (the trial, #94).
 */
public enum LicenseSource {
    MANUAL, PAYMENT, SELF
}
