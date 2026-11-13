package tn.smarthealthcare.dashboard.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.dashboard.entities.Traitement;

import java.util.List;

public interface TraitementRepository extends JpaRepository<Traitement, Long> {
    List<Traitement> findByPatientIdOrderByDebutDesc(String patientId);
    List<Traitement> findByPatientIdAndFinIsNullOrderByDebutDesc(String patientId);
}
