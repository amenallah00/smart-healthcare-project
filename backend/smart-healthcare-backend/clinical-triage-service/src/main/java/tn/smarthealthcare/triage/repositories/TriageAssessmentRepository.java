package tn.smarthealthcare.triage.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.triage.entities.TriageAssessment;

import java.util.List;

public interface TriageAssessmentRepository extends JpaRepository<TriageAssessment, Long> {
    List<TriageAssessment> findTop20ByPatientIdOrderByAssessedAtDesc(String patientId);
    List<TriageAssessment> findTop50ByOrderByAssessedAtDesc();
}
