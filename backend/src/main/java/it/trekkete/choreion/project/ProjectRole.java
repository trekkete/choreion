package it.trekkete.choreion.project;

/** Role of a user in a project (#91). */
public enum ProjectRole {
    /** Holds the license the project uses; manages members, roles and the project itself. */
    OWNER,
    /** Edits the content and maps users to athletes. */
    EDITOR,
    /** Watches (playback only). */
    ATHLETE,
    /** A platform admin with an access approved by the owner, for a limited time (D89). */
    ADMIN;

    public boolean canEdit() {
        return this != ATHLETE;
    }
}
