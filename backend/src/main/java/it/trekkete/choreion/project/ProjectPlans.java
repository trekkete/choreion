package it.trekkete.choreion.project;

import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import it.trekkete.choreion.common.ApiException;
import it.trekkete.choreion.license.LicenseDtos.EntitlementDto;
import it.trekkete.choreion.license.LicensePlan;
import it.trekkete.choreion.license.LicenseService;

/**
 * License limits on projects (#92, D87, D88, D90). The owner's best active license decides:
 * without one every project of theirs is blocked; with a limit N, at most N projects may be active
 * (not parked), otherwise all of them are blocked until the owner parks the extra ones. A blocked
 * project is read-only for its owner (and an admin with access) and hidden from the other members.
 * During the trial projects cannot be imported or exported.
 */
@Service
@Transactional(readOnly = true)
public class ProjectPlans {

    private final ProjectRepository projects;
    private final LicenseService licenses;

    public ProjectPlans(ProjectRepository projects, LicenseService licenses) {
        this.projects = projects;
        this.licenses = licenses;
    }

    /** What the owner's plan allows now and how much of it is used. */
    public record OwnerPlan(Optional<EntitlementDto> entitlement, long owned, long active) {

        public boolean licensed() {
            return entitlement.isPresent();
        }

        /** Null = unlimited (or no license: see {@link #licensed()}). */
        public Integer maxProjects() {
            return entitlement.isPresent() ? entitlement.get().maxProjects() : Integer.valueOf(0);
        }

        public boolean overLimit() {
            return licensed() && maxProjects() != null && active > maxProjects();
        }

        public boolean roomForOneMore() {
            return licensed() && (maxProjects() == null || active < maxProjects());
        }

        public boolean trial() {
            return entitlement.map(e -> e.plan() == LicensePlan.TRIAL).orElse(false);
        }

        /** Import and export of .choreion files: with a paid or manual license, not in the trial. */
        public boolean filesAllowed() {
            return licensed() && !trial();
        }
    }

    public OwnerPlan planOf(UUID ownerId) {
        return new OwnerPlan(licenses.entitlement(ownerId), projects.countByOwnerId(ownerId),
                projects.countByOwnerIdAndParkedFalse(ownerId));
    }

    public BlockReason blockReason(Project project) {
        return blockReason(project, planOf(project.getOwnerId()));
    }

    public BlockReason blockReason(Project project, OwnerPlan plan) {
        if (!plan.licensed()) {
            return BlockReason.NO_LICENSE;
        }
        if (project.isParked()) {
            return BlockReason.PARKED;
        }
        return plan.overLimit() ? BlockReason.OVER_LIMIT : null;
    }

    /** Before creating or importing a project of the user. */
    public void requireRoomForProject(UUID userId, boolean importing) {
        OwnerPlan plan = planOf(userId);
        if (!plan.licensed()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "license_required", "An active license is needed");
        }
        if (importing && plan.trial()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_in_trial", "Not available during the trial");
        }
        if (!plan.roomForOneMore()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "plan_limit_reached",
                    "The plan allows no more active projects");
        }
    }

    /** Export or replace a project from a file: the owner's plan must not be a trial. */
    public void requireFilesAllowed(Project project) {
        if (planOf(project.getOwnerId()).trial()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_in_trial", "Not available during the trial");
        }
    }

    /** Parking a project frees a place; unparking needs one. */
    @Transactional
    public void setParked(Project project, boolean parked) {
        if (project.isParked() == parked) {
            return;
        }
        if (!parked && !planOf(project.getOwnerId()).roomForOneMore()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "plan_limit_reached",
                    "The plan allows no more active projects");
        }
        project.setParked(parked);
    }
}
