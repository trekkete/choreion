package it.trekkete.choreion.user;

/**
 * Platform role. What a user may do on a project depends on their role in that project
 * ({@link it.trekkete.choreion.project.ProjectRole}, #91).
 */
public enum Role {
    /** Users, licenses and configuration; projects of others only with the owner's approval. */
    ADMIN,
    /** Everyone else. */
    USER
}
