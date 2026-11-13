package tn.smarthealthcare.dashboard.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import tn.smarthealthcare.dashboard.entities.Patient;

/** JpaSpecificationExecutor permet le filtrage dynamique (service / pathologie / risque). */
public interface PatientRepository extends JpaRepository<Patient, String>, JpaSpecificationExecutor<Patient> {
}
