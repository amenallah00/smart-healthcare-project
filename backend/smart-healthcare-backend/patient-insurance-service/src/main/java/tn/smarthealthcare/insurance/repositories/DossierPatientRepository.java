package tn.smarthealthcare.insurance.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.insurance.entities.DossierPatient;

public interface DossierPatientRepository extends JpaRepository<DossierPatient, String> {
}
