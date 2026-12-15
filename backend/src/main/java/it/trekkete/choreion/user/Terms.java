package it.trekkete.choreion.user;

/**
 * Version of the terms of use and privacy notice shown at registration (#94). The texts are in the
 * frontend (pages /terms and /privacy); change this together with them, so that the acceptance
 * recorded with each account says which texts it refers to.
 */
public final class Terms {

    /** Draft texts, to be replaced before opening registration in production (docs/legal-production.md). */
    public static final String VERSION = "2026-12-15-bozza";

    private Terms() {
    }
}
