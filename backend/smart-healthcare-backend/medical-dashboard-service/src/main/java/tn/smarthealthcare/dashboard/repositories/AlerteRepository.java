package tn.smarthealthcare.dashboard.repositories;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.dashboard.entities.Alerte;

import java.util.List;

public interface AlerteRepository extends JpaRepository<Alerte, Long> {
    List<Alerte> findByPatientIdOrderByCreeLeDesc(String patientId, Pageable pageable);
    List<Alerte> findByPatientIdAndTraiteeOrderByCreeLeDesc(String patientId, boolean traitee, Pageable pageable);
    List<Alerte> findAllByOrderByCreeLeDesc(Pageable pageable);
    List<Alerte> findByTraiteeOrderByCreeLeDesc(boolean traitee, Pageable pageable);
    long countByTraitee(boolean traitee);
}
