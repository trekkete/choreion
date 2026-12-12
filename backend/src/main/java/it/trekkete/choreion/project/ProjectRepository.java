package it.trekkete.choreion.project;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProjectRepository extends JpaRepository<Project, UUID> {

    List<Project> findAllByOrderByNameAsc();

    @Query("select p from Project p where p.id in "
            + "(select m.projectId from ProjectMember m where m.userId = :userId) order by p.name")
    List<Project> findAllForMember(UUID userId);
}
