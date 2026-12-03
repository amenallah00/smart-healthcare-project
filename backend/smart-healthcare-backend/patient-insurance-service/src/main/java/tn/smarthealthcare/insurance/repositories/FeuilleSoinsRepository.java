package tn.smarthealthcare.insurance.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.insurance.entities.FeuilleSoins;

import java.util.List;

public interface FeuilleSoinsRepository extends JpaRepository<FeuilleSoins, Long> {
    List<FeuilleSoins> findByPatientIdOrderByDateSoinsDesc(String patientId);
    boolean existsByNumero(String numero);
}
