package tn.smarthealthcare.portal.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.portal.entities.PersonalVital;

import java.util.List;

public interface PersonalVitalRepository extends JpaRepository<PersonalVital, Long> {
    List<PersonalVital> findByPatientIdOrderByRecordedAtDesc(String patientId);
}
