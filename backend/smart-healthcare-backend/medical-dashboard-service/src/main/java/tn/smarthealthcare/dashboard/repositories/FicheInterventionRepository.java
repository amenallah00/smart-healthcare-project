package tn.smarthealthcare.dashboard.repositories;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.dashboard.entities.FicheIntervention;

import java.util.List;

public interface FicheInterventionRepository extends JpaRepository<FicheIntervention, Long> {
    List<FicheIntervention> findAllByOrderByCreeLeDesc(Pageable pageable);
}
