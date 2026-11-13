package tn.smarthealthcare.portal.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.portal.entities.Patient;

public interface PatientRepository extends JpaRepository<Patient, String> {
}
