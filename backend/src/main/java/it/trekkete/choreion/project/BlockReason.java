package it.trekkete.choreion.project;

/** Why a project is blocked (#92): read-only for its owner, hidden from the others. */
public enum BlockReason {
    /** The owner has no active license (expired, revoked or never had one). */
    NO_LICENSE,
    /** The owner set it aside to stay within the plan. */
    PARKED,
    /** The owner has more active projects than the plan allows and has to choose (D88). */
    OVER_LIMIT
}
