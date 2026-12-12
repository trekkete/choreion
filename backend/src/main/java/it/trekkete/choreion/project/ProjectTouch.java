package it.trekkete.choreion.project;

import java.time.Clock;
import java.time.Instant;
import java.util.UUID;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Bumps a project's {@code updatedAt} after any content change. */
@Component
public class ProjectTouch {

    private final ProjectRepository projects;
    private final Clock clock;

    public ProjectTouch(ProjectRepository projects, Clock clock) {
        this.projects = projects;
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void touch(UUID projectId) {
        projects.findById(projectId).ifPresent(p -> p.touch(Instant.now(clock)));
    }
}
