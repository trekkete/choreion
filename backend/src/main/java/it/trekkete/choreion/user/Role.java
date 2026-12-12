package it.trekkete.choreion.user;

public enum Role {
    /** Everything: projects, users, assignments, plus editor powers on every project. */
    ADMIN,
    /** Full content rights on the projects they are assigned to. */
    EDITOR,
    /** Read-only playback of assigned projects. */
    USER
}
